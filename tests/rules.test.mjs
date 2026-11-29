import { after, before, beforeEach, test } from "node:test";
import { readFile } from "node:fs/promises";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";

let env;
const owner = "example-owner";
const other = "another-owner";
const data = () => ({
  title: "Review dialog focus",
  description: "Check keyboard navigation.",
  status: "inbox",
  priority: "High",
  area: "Interface",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});
const ticket = (client, uid = owner) =>
  doc(client, "users", uid, "tickets", "example");
before(async () => {
  const rules = await readFile(
    new URL("../firestore.rules", import.meta.url),
    "utf8",
  );
  const address = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8185";
  const [host, port] = address.split(":");
  env = await initializeTestEnvironment({
    projectId: "demo-bugflow",
    firestore: { host, port: Number(port), rules },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
});
after(async () => {
  await env?.cleanup();
});

test("an owner can create, list, read, move, and delete a ticket", async () => {
  const db = env.authenticatedContext(owner).firestore();
  const ref = ticket(db);
  await assertSucceeds(setDoc(ref, data()));
  await assertSucceeds(getDocs(collection(db, "users", owner, "tickets")));
  await assertSucceeds(getDoc(ref));
  await assertSucceeds(
    updateDoc(ref, { status: "done", updatedAt: serverTimestamp() }),
  );
  await assertSucceeds(deleteDoc(ref));
});

test("another user and a signed-out client cannot access the board", async () => {
  await assertSucceeds(
    setDoc(ticket(env.authenticatedContext(owner).firestore()), data()),
  );
  for (const db of [
    env.authenticatedContext(other).firestore(),
    env.unauthenticatedContext().firestore(),
  ]) {
    const ref = ticket(db);
    await assertFails(getDoc(ref));
    await assertFails(getDocs(collection(db, "users", owner, "tickets")));
    await assertFails(
      setDoc(doc(db, "users", owner, "tickets", "other"), data()),
    );
    await assertFails(
      updateDoc(ref, { status: "done", updatedAt: serverTimestamp() }),
    );
    await assertFails(deleteDoc(ref));
  }
});

test("rules validate ticket fields and preserve the creation timestamp", async () => {
  const ref = ticket(env.authenticatedContext(owner).firestore());
  for (const extra of [
    { title: "" },
    { title: "   " },
    { title: "x".repeat(121) },
    { priority: "Unknown" },
    { area: "Other" },
    { status: "closed" },
    { description: 22 },
    { extra: true },
    { createdAt: Timestamp.fromMillis(0) },
    { updatedAt: Timestamp.fromMillis(0) },
  ]) {
    await assertFails(setDoc(ref, { ...data(), ...extra }));
  }
  await assertSucceeds(setDoc(ref, data()));
  await assertFails(
    updateDoc(ref, {
      createdAt: Timestamp.fromMillis(0),
      updatedAt: serverTimestamp(),
    }),
  );
});
