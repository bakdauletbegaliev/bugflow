import { useEffect, useState } from "react";
import {
  AlignJustify,
  Boxes,
  CheckCheck,
  CircleDot,
  Cloud,
  Code2,
  Database,
  FolderOpen,
  HardDrive,
  KanbanSquare,
  Layers3,
  List,
  LogIn,
  LogOut,
  Monitor,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Account } from "./cloud";
import { cloudAvailable, partialConfig, useEmulators } from "./config";
import { IssueDialog, AccountDialog } from "./dialogs";
import { boardKey, changeLocal, readLocal } from "./local";
import {
  areas,
  difference,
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

const areaIcons = { Interface: Monitor, Platform: Code2, Data: Database };
type Editor = { ticket: Ticket | null; status: Status };
function Logo() {
  return (
    <div className="brand">
      <span className="logo">
        <Layers3 size={24} />
      </span>
      <b>
        BugFlow<span>.</span>
      </b>
    </div>
  );
}
function PriorityTag({ priority }: { priority: Priority }) {
  return (
    <span className={"tag " + priority.toLowerCase()}>
      <i />
      {priority}
    </span>
  );
}

export default function App() {
  const [user, setUser] = useState<Account | null>(null);
  const [ready, setReady] = useState(!cloudAvailable);
  const [authError, setAuthError] = useState("");
  useEffect(() => {
    if (!cloudAvailable) return;
    let active = true;
    let stop: (() => void) | undefined;
    import("./cloud")
      .then((cloud) => {
        if (active)
          stop = cloud.watchAccount((account) => {
            setUser(account);
            setReady(true);
          });
      })
      .catch(() => {
        if (active) {
          setAuthError(
            "Firebase could not start. Check the configuration to enable sign-in.",
          );
          setReady(true);
        }
      });
    return () => {
      active = false;
      stop?.();
    };
  }, []);
  if (!ready)
    return (
      <main className="boot">
        <Logo />
        <p role="status">Opening your workspace…</p>
      </main>
    );
  return (
    <Workspace key={user?.uid || "local"} user={user} authError={authError} />
  );
}

function Workspace({
  user,
  authError,
}: {
  user: Account | null;
  authError: string;
}) {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<Priority | "All priorities">(
    "All priorities",
  );
  const [area, setArea] = useState<Area | "All areas">("All areas");
  const [view, setView] = useState<"board" | "list">("board");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [accountPanel, setAccountPanel] = useState(false);
  const [dragOver, setDragOver] = useState<Status | null>(null);
  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    const receive = (items: Ticket[]) => {
      if (active) {
        setTickets(items);
        setLoading(false);
        setError("");
      }
    };
    const fail = () => {
      if (active) {
        setLoading(false);
        setError(
          user
            ? "The cloud board could not be loaded. Check your connection and Firestore rules."
            : "The local board could not be opened. Check the browser storage settings.",
        );
      }
    };
    function localSync() {
      try {
        receive(readLocal());
      } catch {
        fail();
      }
    }
    function storage(e: StorageEvent) {
      if (e.key === boardKey || !e.key) localSync();
    }
    if (user)
      import("./cloud")
        .then((cloud) => {
          if (active) stop = cloud.watchTickets(user.uid, receive, fail);
        })
        .catch(fail);
    else {
      localSync();
      window.addEventListener("storage", storage);
    }
    return () => {
      active = false;
      stop?.();
      window.removeEventListener("storage", storage);
    };
  }, [user]);

  async function change(id: string | null, patch: Partial<Draft> | null) {
    if (user) {
      try {
        const cloud = await import("./cloud");
        await cloud.changeCloud(user.uid, id, patch);
      } catch {
        throw new Error(
          "Could not save to Firebase. Check your connection and access rules.",
        );
      }
    } else {
      try {
        setTickets(await changeLocal(id, patch));
      } catch (e) {
        throw new Error(
          e instanceof Error && e.message.includes("removed")
            ? e.message
            : "The browser could not save this issue. Check the available storage.",
        );
      }
    }
  }
  const filtered = tickets
    .filter((t) => {
      const searchText = [
        ticketRef(t.id),
        t.title,
        t.description,
        t.area,
        t.priority,
        statuses[t.status],
      ]
        .join(" ")
        .toLowerCase();
      return (
        (area === "All areas" || area === t.area) &&
        (priority === "All priorities" || priority === t.priority) &&
        searchText.includes(query.trim().toLowerCase())
      );
    })
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
  const hasFilter =
    !!query || area !== "All areas" || priority !== "All priorities";
  function reset() {
    setQuery("");
    setPriority("All priorities");
    setArea("All areas");
  }
  function open(ticket: Ticket) {
    setEditor({ ticket, status: ticket.status });
  }
  async function dropIssue(id: string, status: Status) {
    setDragOver(null);
    const ticket = tickets.find((t) => t.id === id);
    if (ticket && ticket.status !== status) {
      try {
        await change(id, { status });
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "The issue could not be moved.",
        );
      }
    }
  }
  const areaButton = (value: Area | "All areas") => {
    const Icon = value === "All areas" ? Boxes : areaIcons[value];
    return (
      <button
        key={value}
        aria-pressed={area === value}
        onClick={() => setArea(value)}
      >
        <Icon size={16} />
        {value}
      </button>
    );
  };
  const empty = (
    <div className="empty">
      <FolderOpen size={26} />
      <h2>{hasFilter ? "No matching issues" : "Your board is ready"}</h2>
      <p>
        {hasFilter
          ? "Try a different query or clear the filters."
          : "Create your first issue to start tracking work."}
      </p>
      <button
        className="secondary"
        onClick={
          hasFilter ? reset : () => setEditor({ ticket: null, status: "inbox" })
        }
      >
        {hasFilter ? "Clear filters" : "Create an issue"}
      </button>
    </div>
  );
  return (
    <div className="layout">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Issue views">
          <p className="rail-label">Workspace</p>
          <div className="rail-items">
            <button
              aria-current={view === "board" ? "page" : undefined}
              onClick={() => setView("board")}
            >
              <KanbanSquare size={17} />
              Issue board
            </button>
            <button
              aria-current={view === "list" ? "page" : undefined}
              onClick={() => setView("list")}
            >
              <List size={17} />
              Issue list
            </button>
          </div>
          <p className="rail-label area-label">Project areas</p>
          <div className="rail-items area-nav">
            {(["All areas", ...areas] as const).map(areaButton)}
          </div>
        </nav>
        <div className="storage">
          {user ? <Cloud size={19} /> : <HardDrive size={19} />}
          <div>
            <strong>
              {user
                ? useEmulators
                  ? "Emulator workspace"
                  : "Cloud workspace"
                : "Local workspace"}
            </strong>
            <small>{user?.email || "Saved in this browser"}</small>
          </div>
        </div>
        {cloudAvailable && !authError && (
          <button
            className="access"
            onClick={() => {
              if (user)
                void import("./cloud")
                  .then((c) => c.logOut())
                  .catch(() => setError("Sign-out failed. Try again."));
              else setAccountPanel(true);
            }}
          >
            {user ? <LogOut size={15} /> : <LogIn size={15} />}{" "}
            {user ? "Sign out" : "Sign in to Firebase"}
          </button>
        )}
      </aside>
      <main>
        <div className="breadcrumb">
          <span>Workspace</span>
          <b>/</b> Issues
        </div>
        <header className="page-head">
          <div>
            <h1>
              {view === "board" ? "Issue board" : "Issue list"}
              <em>.</em>
            </h1>
            <p>
              {user
                ? "Your private workspace for tracking and resolving issues."
                : "Track bugs from first report to resolution."}
            </p>
          </div>
          <button
            className="primary"
            disabled={loading}
            onClick={() => setEditor({ ticket: null, status: "inbox" })}
          >
            <Plus size={17} /> New issue
          </button>
        </header>
        {(partialConfig || authError || error) && (
          <p className="alert" role="alert">
            {error ||
              authError ||
              "Complete the four Firebase settings to enable sign-in. The local board is available."}
          </p>
        )}
        <section className="summary" aria-label="Board totals">
          <div>
            <span className="metric-icon">
              <AlignJustify size={18} />
            </span>
            <div>
              <span>Total issues</span>
              <strong>{loading ? "…" : tickets.length}</strong>
            </div>
          </div>
          <div>
            <span className="metric-icon hot">
              <CircleDot size={18} />
            </span>
            <div>
              <span>High priority, open</span>
              <strong>
                {loading
                  ? "…"
                  : tickets.filter(
                      (t) => t.priority === "High" && t.status !== "done",
                    ).length}
              </strong>
            </div>
          </div>
          <div>
            <span className="metric-icon complete">
              <CheckCheck size={18} />
            </span>
            <div>
              <span>Resolved</span>
              <strong>
                {loading
                  ? "…"
                  : tickets.filter((t) => t.status === "done").length}
              </strong>
            </div>
          </div>
        </section>
        <div className="filters">
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search issues"
              placeholder="Search issues…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="priority-filter">
            <SlidersHorizontal size={15} />
            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as typeof priority)}
            >
              <option>All priorities</option>
              {priorities.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          {hasFilter && (
            <button className="text-button" onClick={reset}>
              <X size={14} />
              Clear filters
            </button>
          )}
        </div>
        {loading ? (
          <p role="status">Loading issues…</p>
        ) : !filtered.length ? (
          empty
        ) : view === "board" ? (
          <section className="board" aria-label="Issue board">
            {statusIds.map((s) => {
              const column = filtered.filter((t) => t.status === s);
              return (
                <section
                  className={
                    "column col-" + s + (dragOver === s ? " over" : "")
                  }
                  key={s}
                  aria-label={statuses[s]}
                  onDragOver={(e) => {
                    if (
                      e.dataTransfer.types.includes("application/x-bugflow-id")
                    ) {
                      e.preventDefault();
                      setDragOver(s);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (
                      !e.currentTarget.contains(e.relatedTarget as Node | null)
                    )
                      setDragOver(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    void dropIssue(
                      e.dataTransfer.getData("application/x-bugflow-id"),
                      s,
                    );
                  }}
                >
                  <header className="column-head">
                    <div>
                      <span className="status-mark" />
                      <h2>{statuses[s]}</h2>
                      <span className="count">{column.length}</span>
                    </div>
                    <button
                      className="icon-button"
                      aria-label={"Add issue to " + statuses[s]}
                      onClick={() => setEditor({ ticket: null, status: s })}
                    >
                      <Plus size={16} />
                    </button>
                  </header>
                  {column.map((t) => (
                    <button
                      key={t.id}
                      className="ticket"
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "application/x-bugflow-id",
                          t.id,
                        );
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragEnd={() => setDragOver(null)}
                      onClick={() => open(t)}
                    >
                      <span className="ref">{ticketRef(t.id)}</span>
                      <strong>{t.title}</strong>
                      <span className="ticket-meta">
                        <PriorityTag priority={t.priority} />
                        <span>{t.area}</span>
                      </span>
                    </button>
                  ))}
                  {!column.length && (
                    <p className="column-empty">No issues here</p>
                  )}
                </section>
              );
            })}
          </section>
        ) : (
          <section className="issue-list" aria-label="Issues">
            {filtered.map((t) => (
              <button key={t.id} onClick={() => open(t)}>
                <span className="ref">{ticketRef(t.id)}</span>
                <strong>{t.title}</strong>
                <span className={"list-state col-" + t.status}>
                  <i className="status-mark" />
                  {statuses[t.status]}
                </span>
                <PriorityTag priority={t.priority} />
              </button>
            ))}
          </section>
        )}
      </main>
      {editor && (
        <IssueDialog
          ticket={editor.ticket}
          status={editor.status}
          onClose={() => setEditor(null)}
          onChange={async (draft) => {
            const patch =
              editor.ticket && draft ? difference(editor.ticket, draft) : draft;
            if (patch === null || Object.keys(patch).length)
              await change(editor.ticket?.id || null, patch);
          }}
        />
      )}
      {accountPanel && <AccountDialog onClose={() => setAccountPanel(false)} />}
    </div>
  );
}
