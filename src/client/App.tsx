import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  FluentProvider,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  Switch,
  Textarea,
  Tooltip,
  webLightTheme
} from "@fluentui/react-components";
import {
  Add24Regular,
  ArrowUpRight24Regular,
  Delete24Regular,
  Dismiss24Regular,
  Edit24Regular,
  Globe24Regular,
  Key24Regular,
  Link24Regular,
  Save24Regular,
  Search24Regular,
  SignOut24Regular,
  Star24Filled,
  Star24Regular
} from "@fluentui/react-icons";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { api, ApiError, type SessionResponse } from "./api";
import {
  defaultCategories,
  faviconUrl,
  filterAndSortSites,
  normalizeSiteInput,
  type Site,
  type SiteInput,
  type SiteStatus
} from "../shared/site";

type View = "portal" | "admin";

const emptyDraft: SiteInput = {
  title: "",
  url: "",
  description: "",
  category: "Other",
  tags: [],
  logoUrl: "",
  screenshotUrl: "",
  status: "published",
  featured: false,
  sortOrder: 100
};

export function App() {
  const [view, setView] = useState<View>(window.location.hash === "#admin" ? "admin" : "portal");
  const [sites, setSites] = useState<Site[]>([]);
  const [adminSites, setAdminSites] = useState<Site[]>([]);
  const [session, setSession] = useState<SessionResponse>({ authenticated: false, user: null });
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string>("");

  useEffect(() => {
    const onHashChange = () => setView(window.location.hash === "#admin" ? "admin" : "portal");
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    void refreshInitial();
  }, []);

  useEffect(() => {
    if (view === "admin" && session.authenticated) {
      void refreshAdminSites();
    }
  }, [view, session.authenticated]);

  async function refreshInitial() {
    setLoading(true);
    try {
      const [publicSites, currentSession] = await Promise.all([api.listSites(), api.session()]);
      setSites(publicSites);
      setSession(currentSession);
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function refreshPublicSites() {
    const publicSites = await api.listSites();
    setSites(publicSites);
  }

  async function refreshAdminSites() {
    try {
      const records = await api.listAdminSites();
      setAdminSites(records);
    } catch (error) {
      setNotice(errorMessage(error));
    }
  }

  function navigate(nextView: View) {
    window.location.hash = nextView === "admin" ? "admin" : "";
    setView(nextView);
  }

  return (
    <FluentProvider theme={webLightTheme}>
      <div className="app-shell">
        <header className="topbar">
          <button className="brand" type="button" onClick={() => navigate("portal")}>
            <span className="brand-mark">
              <Globe24Regular />
            </span>
            <span>
              <strong>MainPage</strong>
              <small>网站导航门户</small>
            </span>
          </button>
          <nav className="top-actions" aria-label="主导航">
            <Button appearance={view === "portal" ? "primary" : "subtle"} onClick={() => navigate("portal")}>
              门户
            </Button>
            <Button
              appearance={view === "admin" ? "primary" : "subtle"}
              icon={<Key24Regular />}
              onClick={() => navigate("admin")}
            >
              管理
            </Button>
          </nav>
        </header>

        {notice ? (
          <MessageBar intent="warning" className="app-message">
            <MessageBarBody>{notice}</MessageBarBody>
            <Button appearance="transparent" icon={<Dismiss24Regular />} onClick={() => setNotice("")} />
          </MessageBar>
        ) : null}

        {loading ? (
          <main className="loading-state">
            <Spinner label="正在载入门户内容" />
          </main>
        ) : view === "portal" ? (
          <PortalView sites={sites} onAdmin={() => navigate("admin")} />
        ) : session.authenticated ? (
          <AdminView
            session={session}
            sites={adminSites}
            onLogout={async () => {
              await api.logout();
              setSession({ authenticated: false, user: null });
              setAdminSites([]);
            }}
            onChanged={async (message) => {
              await Promise.all([refreshAdminSites(), refreshPublicSites()]);
              setNotice(message);
            }}
          />
        ) : (
          <LoginView
            onLogin={async (username, password) => {
              const nextSession = await api.login(username, password);
              setSession(nextSession);
              await refreshAdminSites();
            }}
          />
        )}
      </div>
    </FluentProvider>
  );
}

function PortalView({ sites, onAdmin }: { sites: Site[]; onAdmin: () => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = useMemo(
    () => ["all", ...Array.from(new Set(sites.map((site) => site.category))).sort((a, b) => a.localeCompare(b, "zh-CN"))],
    [sites]
  );
  const visibleSites = useMemo(() => filterAndSortSites(sites, { query, category }), [sites, query, category]);

  return (
    <main className="portal-layout">
      <section className="portal-toolbar" aria-label="门户筛选">
        <div className="portal-heading">
          <span className="eyebrow">Curated Web Directory</span>
          <h1>把值得访问的网站，整理成一个清爽入口。</h1>
        </div>
        <div className="search-row">
          <Field label="搜索网站">
            <Input
              size="large"
              value={query}
              contentBefore={<Search24Regular />}
              placeholder="搜索标题、描述、标签或域名"
              onChange={(_, data) => setQuery(data.value)}
            />
          </Field>
          <Field label="分类">
            <select className="native-select" value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "all" ? "全部分类" : item}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      {visibleSites.length > 0 ? (
        <section className="site-grid" aria-label="网站列表">
          {visibleSites.map((site) => (
            <SiteCard key={site.id} site={site} />
          ))}
        </section>
      ) : (
        <section className="empty-panel">
          <Globe24Regular />
          <h2>还没有匹配的网站</h2>
          <p>换个关键词，或进入管理后台添加新的门户条目。</p>
          <Button appearance="primary" icon={<Add24Regular />} onClick={onAdmin}>
            添加网站
          </Button>
        </section>
      )}
    </main>
  );
}

function SiteCard({ site }: { site: Site }) {
  const imageUrl = site.logoUrl || faviconUrl(site.url);

  return (
    <Card className="site-card">
      <div className="site-visual">
        {site.screenshotUrl ? (
          <img src={site.screenshotUrl} alt="" loading="lazy" />
        ) : (
          <div className="site-preview" aria-hidden="true">
            <img src={imageUrl} alt="" />
            <span>{site.domain}</span>
          </div>
        )}
      </div>
      <CardHeader
        image={<img className="site-logo" src={imageUrl} alt="" loading="lazy" />}
        header={
          <div className="card-title-row">
            <h2>{site.title}</h2>
            {site.featured ? (
              <Tooltip content="推荐" relationship="label">
                <Star24Filled className="featured-icon" />
              </Tooltip>
            ) : null}
          </div>
        }
        description={<span className="domain-line">{site.domain}</span>}
      />
      <p className="site-description">{site.description}</p>
      <div className="tag-row">
        <Badge appearance="filled" color="brand">
          {site.category}
        </Badge>
        {site.tags.slice(0, 3).map((tag) => (
          <Badge key={tag} appearance="tint">
            {tag}
          </Badge>
        ))}
      </div>
      <Button as="a" href={site.url} target="_blank" rel="noreferrer" icon={<ArrowUpRight24Regular />}>
        打开网站
      </Button>
    </Card>
  );
}

function LoginView({ onLogin }: { onLogin: (username: string, password: string) => Promise<void> }) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onLogin(username, password);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="auth-layout">
      <form className="auth-panel" onSubmit={submit}>
        <span className="eyebrow">Admin</span>
        <h1>登录后台</h1>
        <Field label="用户名">
          <Input value={username} onChange={(_, data) => setUsername(data.value)} autoComplete="username" />
        </Field>
        <Field label="密码">
          <Input
            value={password}
            type="password"
            onChange={(_, data) => setPassword(data.value)}
            autoComplete="current-password"
          />
        </Field>
        {error ? (
          <MessageBar intent="error">
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        ) : null}
        <Button appearance="primary" icon={<Key24Regular />} type="submit" disabled={saving}>
          {saving ? "登录中" : "登录"}
        </Button>
      </form>
    </main>
  );
}

function AdminView({
  session,
  sites,
  onLogout,
  onChanged
}: {
  session: SessionResponse;
  sites: Site[];
  onLogout: () => Promise<void>;
  onChanged: (message: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<SiteInput>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  function edit(site: Site) {
    setEditingId(site.id);
    setDraft({
      title: site.title,
      url: site.url,
      description: site.description,
      category: site.category,
      tags: site.tags,
      logoUrl: site.logoUrl,
      screenshotUrl: site.screenshotUrl,
      status: site.status,
      featured: site.featured,
      sortOrder: site.sortOrder
    });
    setFormErrors([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setEditingId(null);
    setDraft(emptyDraft);
    setFormErrors([]);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const normalized = normalizeSiteInput(draft);
    if (!normalized.success) {
      setFormErrors(normalized.errors);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await api.updateSite(editingId, normalized.data);
        await onChanged("网站条目已更新");
      } else {
        await api.createSite(normalized.data);
        await onChanged("网站条目已创建");
      }
      reset();
    } catch (error) {
      if (error instanceof ApiError && error.details.length > 0) {
        setFormErrors(error.details);
      } else {
        setFormErrors([errorMessage(error)]);
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove(site: Site) {
    if (!window.confirm(`删除 ${site.title}？`)) {
      return;
    }
    await api.deleteSite(site.id);
    await onChanged("网站条目已删除");
    if (editingId === site.id) {
      reset();
    }
  }

  return (
    <main className="admin-layout">
      <section className="admin-header">
        <div>
          <span className="eyebrow">Signed in as {session.user?.username}</span>
          <h1>门户编辑台</h1>
        </div>
        <Button icon={<SignOut24Regular />} onClick={onLogout}>
          退出
        </Button>
      </section>

      <section className="admin-grid">
        <form className="editor-panel" onSubmit={submit}>
          <div className="panel-title-row">
            <h2>{editingId ? "编辑网站" : "添加网站"}</h2>
            <Button type="button" appearance="subtle" onClick={reset}>
              新建
            </Button>
          </div>

          <Field label="网站名称">
            <Input value={draft.title} onChange={(_, data) => setDraftField(setDraft, "title", data.value)} />
          </Field>
          <Field label="网站 URL">
            <Input
              value={draft.url}
              contentBefore={<Link24Regular />}
              placeholder="https://example.com"
              onChange={(_, data) => setDraftField(setDraft, "url", data.value)}
            />
          </Field>
          <Field label="一句话介绍">
            <Textarea
              value={draft.description}
              resize="vertical"
              onChange={(_, data) => setDraftField(setDraft, "description", data.value)}
            />
          </Field>

          <div className="two-columns">
            <Field label="分类">
              <select
                className="native-select"
                value={draft.category}
                onChange={(event) => setDraftField(setDraft, "category", event.target.value)}
              >
                {defaultCategories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="排序">
              <Input
                type="number"
                value={String(draft.sortOrder)}
                onChange={(_, data) => setDraftField(setDraft, "sortOrder", Number(data.value || 0))}
              />
            </Field>
          </div>

          <Field label="标签">
            <Input
              value={draft.tags.join(", ")}
              placeholder="design, tools, ai"
              onChange={(_, data) => setDraftField(setDraft, "tags", splitTags(data.value))}
            />
          </Field>
          <Field label="Logo URL">
            <Input value={draft.logoUrl} onChange={(_, data) => setDraftField(setDraft, "logoUrl", data.value)} />
          </Field>
          <Field label="截图 URL">
            <Input
              value={draft.screenshotUrl}
              onChange={(_, data) => setDraftField(setDraft, "screenshotUrl", data.value)}
            />
          </Field>

          <div className="switch-row">
            <Switch
              checked={draft.featured}
              label="推荐展示"
              onChange={(_, data) => setDraftField(setDraft, "featured", Boolean(data.checked))}
            />
            <label className="status-select">
              发布状态
              <select
                className="native-select"
                value={draft.status}
                onChange={(event) => setDraftField(setDraft, "status", event.target.value as SiteStatus)}
              >
                <option value="published">已发布</option>
                <option value="draft">草稿</option>
              </select>
            </label>
          </div>

          {formErrors.length > 0 ? (
            <MessageBar intent="error">
              <MessageBarBody>{formErrors.join("；")}</MessageBarBody>
            </MessageBar>
          ) : null}

          <Button appearance="primary" icon={<Save24Regular />} type="submit" disabled={saving}>
            {saving ? "保存中" : editingId ? "保存修改" : "发布网站"}
          </Button>
        </form>

        <section className="admin-list" aria-label="已收录网站">
          <div className="panel-title-row">
            <h2>已收录 {sites.length} 个</h2>
          </div>
          {sites.map((site) => (
            <article className="admin-row" key={site.id}>
              <img src={site.logoUrl || faviconUrl(site.url)} alt="" />
              <div>
                <h3>{site.title}</h3>
                <p>{site.domain}</p>
                <div className="tag-row">
                  <Badge appearance={site.status === "published" ? "filled" : "outline"}>
                    {site.status === "published" ? "已发布" : "草稿"}
                  </Badge>
                  {site.featured ? (
                    <Badge appearance="tint" icon={<Star24Regular />}>
                      推荐
                    </Badge>
                  ) : null}
                </div>
              </div>
              <div className="row-actions">
                <Tooltip content="编辑" relationship="label">
                  <Button icon={<Edit24Regular />} onClick={() => edit(site)} />
                </Tooltip>
                <Tooltip content="删除" relationship="label">
                  <Button icon={<Delete24Regular />} onClick={() => void remove(site)} />
                </Tooltip>
              </div>
            </article>
          ))}
        </section>
      </section>
    </main>
  );
}

function setDraftField<K extends keyof SiteInput>(
  setDraft: (updater: (draft: SiteInput) => SiteInput) => void,
  key: K,
  value: SiteInput[K]
) {
  setDraft((current) => ({ ...current, [key]: value }));
}

function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "操作失败，请稍后再试";
}

