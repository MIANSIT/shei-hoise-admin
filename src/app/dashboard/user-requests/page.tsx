"use client";

import { useEffect, useState } from "react";
import {
  getAllRequest,
  toggleSolved,
} from "@/lib/queries/userRequest/getAllRequest";
import {
  Avatar, Empty, FilterBar, PageBody, SearchBox, Skeleton, Tabs,
} from "@/app/component/ui/panel";

type RequestTab = "open" | "solved" | "all";

const matchesTab = (m: { is_solved: boolean }, t: RequestTab) =>
  t === "all" || !!m.is_solved === (t === "solved");

const replyLink = (m: { email: string; message: string }) => {
  const short = m.message.length > 50 ? `${m.message.substring(0, 50)}...` : m.message;
  return `mailto:${m.email}?subject=${encodeURIComponent(`Follow-up on your request: "${short}"`)}`;
};

interface Message {
  id: string;
  full_name: string;
  email: string;
  company_name: string;
  message: string;
  created_at: string;
  source: string;
  is_solved: boolean;
}

export default function UserRequestsPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<RequestTab>("open");
  const [limit, setLimit] = useState(20);

  useEffect(() => {
    const fetchMessages = async () => {
      setLoading(true);
      const data = await getAllRequest();
      setMessages(data);
      setLoading(false);
    };
    fetchMessages();
  }, []);

  const handleToggle = async (id: string, current: boolean) => {
    const updated = await toggleSolved(id, !current);
    if (updated) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === id ? { ...msg, is_solved: !current } : msg
        )
      );
    }
  };

  const q = search.toLowerCase();
  const searched = messages.filter(
    (m) => !q || [m.full_name, m.email, m.company_name, m.message].some((v) => v?.toLowerCase().includes(q)),
  );
  const visible = searched.filter((m) => matchesTab(m, tab));

  return (
    <PageBody>
      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Search name, email or message" />
        <Tabs
          value={tab}
          onChange={(t) => { setTab(t); setLimit(20); }}
          items={([
            { key: "open", label: "Open" },
            { key: "solved", label: "Solved" },
            { key: "all", label: "All" },
          ] as const).map((t) => ({ ...t, count: searched.filter((m) => matchesTab(m, t.key)).length }))}
        />
      </FilterBar>

      {loading ? (
        <Skeleton />
      ) : visible.length === 0 ? (
        <Empty>{tab === "open" && !search ? "No open requests. All answered." : "No requests match your filter"}</Empty>
      ) : (
        <div className="grid gap-3.5">
          {visible.slice(0, limit).map((m) => (
            <article key={m.id} className="sh-card grid gap-2.5 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={m.full_name || m.email} />
                <div className="min-w-0">
                  <b className="block">{m.full_name}</b>
                  <small className="block truncate text-muted-foreground">
                    {[m.company_name, m.email, m.source].filter(Boolean).join(" · ")}
                  </small>
                </div>
              </div>
              <p className="m-0 whitespace-pre-wrap break-words">{m.message}</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <small className="mr-auto text-muted-foreground">{new Date(m.created_at).toLocaleString("en-GB")}</small>
                <a className="sh-btn sh-btn-ghost !no-underline" href={replyLink(m)} target="_blank" rel="noopener noreferrer">
                  Reply by email
                </a>
                <button
                  type="button"
                  className={`sh-btn ${m.is_solved ? "sh-btn-ghost" : "sh-btn-ok"}`}
                  onClick={() => handleToggle(m.id, m.is_solved)}
                >
                  {m.is_solved ? "Reopen" : "Mark solved"}
                </button>
              </div>
            </article>
          ))}
          {visible.length > limit && (
            <button type="button" className="sh-btn sh-btn-ghost justify-self-center" onClick={() => setLimit(limit + 20)}>
              Show more
            </button>
          )}
        </div>
      )}
    </PageBody>
  );
}
