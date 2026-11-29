import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { X, Trash2 } from "lucide-react";
import {
  areas,
  blankDraft,
  priorities,
  statuses,
  statusIds,
  ticketRef,
  type Area,
  type Draft,
  type Priority,
  type Status,
  type Ticket,
} from "./model";

function Dialog({
  title,
  busy,
  onClose,
  children,
}: {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header className="dialog-header">
        <h2 id="dialog-title">{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function IssueDialog({
  ticket,
  status,
  onChange,
  onClose,
}: {
  ticket: Ticket | null;
  status: Status;
  onChange: (draft: Draft | null) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() =>
    ticket
      ? {
          title: ticket.title,
          description: ticket.description,
          status: ticket.status,
          priority: ticket.priority,
          area: ticket.area,
        }
      : blankDraft(status),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  function update<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((old) => ({ ...old, [field]: value }));
  }
  async function save(value: Draft | null) {
    setBusy(true);
    setError("");
    try {
      await onChange(value);
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "The issue could not be saved.",
      );
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) {
      setError("Enter an issue title.");
      return;
    }
    void save({
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
    });
  }
  return (
    <Dialog
      title={ticket ? "Edit issue" : "New issue"}
      busy={busy}
      onClose={onClose}
    >
      {ticket && <p className="dialog-ref">{ticketRef(ticket.id)}</p>}
      <form onSubmit={submit}>
        <fieldset disabled={busy || confirm} className="fields">
          <label>
            Title
            <input
              autoFocus
              required
              maxLength={120}
              value={draft.title}
              onChange={(e) => update("title", e.target.value)}
              placeholder="What needs attention?"
            />
          </label>
          <label>
            Description
            <textarea
              rows={4}
              maxLength={4000}
              value={draft.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="Add context, expected behavior, or reproduction steps."
            />
          </label>
          <div className="field-row">
            <label>
              Status
              <select
                value={draft.status}
                onChange={(e) => update("status", e.target.value as Status)}
              >
                {statusIds.map((s) => (
                  <option key={s} value={s}>
                    {statuses[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Priority
              <select
                value={draft.priority}
                onChange={(e) => update("priority", e.target.value as Priority)}
              >
                {priorities.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              Area
              <select
                value={draft.area}
                onChange={(e) => update("area", e.target.value as Area)}
              >
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          </div>
        </fieldset>
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        {confirm ? (
          <div className="delete-confirm">
            <p>Delete this issue permanently?</p>
            <div className="actions">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => setConfirm(false)}
              >
                Keep issue
              </button>
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={() => void save(null)}
              >
                Delete issue
              </button>
            </div>
          </div>
        ) : (
          <div className="actions">
            {ticket && (
              <button
                type="button"
                disabled={busy}
                className="delete"
                onClick={() => setConfirm(true)}
              >
                <Trash2 size={15} /> Delete
              </button>
            )}
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </button>
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : ticket ? "Save changes" : "Create issue"}
            </button>
          </div>
        )}
      </form>
    </Dialog>
  );
}

export function AccountDialog({ onClose }: { onClose: () => void }) {
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { logIn } = await import("./cloud");
      await logIn(email.trim(), password, create);
      onClose();
    } catch (e) {
      const code = (e as { code?: string }).code;
      const messages: Record<string, string> = {
        "auth/email-already-in-use": "An account already uses that email.",
        "auth/invalid-credential": "Check your email and password.",
        "auth/weak-password": "Choose a longer password.",
        "auth/network-request-failed":
          "Could not reach Firebase. Check the connection and try again.",
        "auth/too-many-requests": "Please wait before trying again.",
      };
      setError(
        messages[code || ""] ||
          "Could not open the account. Check your details and Firebase configuration.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={create ? "Create an account" : "Sign in to BugFlow"}
      busy={busy}
      onClose={onClose}
    >
      <p className="dialog-help">
        Your Firebase account opens a separate, private issue board.
      </p>
      <form onSubmit={submit}>
        <fieldset className="fields" disabled={busy}>
          <label>
            Email
            <input
              autoFocus
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={create ? "new-password" : "current-password"}
              required
              minLength={create ? 6 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </fieldset>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => {
              setCreate(!create);
              setError("");
            }}
          >
            {create ? "Use an existing account" : "Create an account"}
          </button>
          <button className="primary" disabled={busy}>
            {busy ? "Connecting…" : create ? "Create account" : "Sign in"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
