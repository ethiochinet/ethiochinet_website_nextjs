// src/scripts/manage-admins.js
// Manage admin console users (Firebase Auth account + users/{uid} doc with role "admin").
//
// Requires Google credentials with access to the Firebase project: set
// GOOGLE_APPLICATION_CREDENTIALS, or run `firebase login` and the saved login is used.
//
// Usage:
//   node src/scripts/manage-admins.js list
//   node src/scripts/manage-admins.js rules
//   node src/scripts/manage-admins.js show <email>
//   node src/scripts/manage-admins.js add <email>
//   node src/scripts/manage-admins.js remove <email>
//   node src/scripts/manage-admins.js change-email <old-email> <new-email>
const admin = require('firebase-admin');
const fs = require('fs');
const os = require('os');
const path = require('path');
require('dotenv').config({ path: '.env.local', quiet: true });

// Fall back to the credentials saved by `firebase login`.
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  const dir = path.join(os.homedir(), '.config', 'firebase');
  const file = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => f.endsWith('_application_default_credentials.json'));
  if (file) process.env.GOOGLE_APPLICATION_CREDENTIALS = path.join(dir, file);
}

admin.initializeApp({
  credential: admin.credential.applicationDefault(),
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
});

const auth = admin.auth();
const db = admin.firestore();

const setAdminRole = (user) =>
  db.doc(`users/${user.uid}`).set(
    {
      email: user.email,
      role: 'admin',
      displayName: user.displayName || 'Admin',
      updatedAt: new Date().toISOString(),
    },
    { merge: true },
  );

const list = async () => {
  const snap = await db.collection('users').where('role', '==', 'admin').get();
  snap.docs.forEach((d) => console.log(`${d.get('email')}  (${d.id})`));
};

const add = async (email) => {
  let user;
  try {
    user = await auth.getUserByEmail(email);
    console.log('Auth account already exists, granting admin role.');
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    user = await auth.createUser({ email, emailVerified: false });
    await db.doc(`users/${user.uid}`).set({ createdAt: new Date().toISOString() }, { merge: true });
    console.log('Created auth account.');
  }
  await setAdminRole(user);
  const link = await auth.generatePasswordResetLink(email);
  console.log(`✅ ${email} is an admin (${user.uid})`);
  console.log('Send this link so they can set their password:');
  console.log(link);
};

const changeEmail = async (oldEmail, newEmail) => {
  const user = await auth.getUserByEmail(oldEmail);
  const updated = await auth.updateUser(user.uid, { email: newEmail, emailVerified: false });
  await setAdminRole(updated);
  console.log(`✅ ${oldEmail} → ${newEmail} (${updated.uid}). Password is unchanged.`);
};

const show = async (email) => {
  const user = await auth.getUserByEmail(email);
  const snap = await db.doc(`users/${user.uid}`).get();
  console.log(`${email} (${user.uid}) created ${user.metadata.creationTime}`);
  console.log('Sign-in providers:', user.providerData.map((p) => p.providerId).join(', ') || 'none');
  console.log('users doc:', JSON.stringify(snap.data() ?? null, null, 2));
};

// Revokes admin access only; the Firebase Auth account is kept. Matches users docs
// by email so leftover docs whose Auth account was deleted are cleaned up too.
const remove = async (email) => {
  const snap = await db.collection('users').where('email', '==', email).where('role', '==', 'admin').get();
  if (snap.empty) {
    console.log(`${email} has no admin role.`);
    return;
  }
  for (const d of snap.docs) {
    await d.ref.update({ role: admin.firestore.FieldValue.delete() });
    console.log(`✅ Removed admin role from ${email} (${d.id}).`);
  }
};

const printRules = async () => {
  const ruleset = await admin.securityRules().getFirestoreRuleset();
  console.log(ruleset.source.map((s) => s.content).join('\n'));
};

const [command, ...args] = process.argv.slice(2);
const commands = {
  list: () => list(),
  rules: () => printRules(),
  show: () => args[0] && show(args[0]),
  add: () => args[0] && add(args[0]),
  remove: () => args[0] && remove(args[0]),
  'change-email': () => args[1] && changeEmail(args[0], args[1]),
};

const run = commands[command]?.();
if (!run) {
  console.log('Usage: list | rules | show <email> | add <email> | remove <email> | change-email <old-email> <new-email>');
  process.exit(1);
}
run.then(() => process.exit(0)).catch((error) => {
  console.error('❌', error.code || '', error.message);
  process.exit(1);
});
