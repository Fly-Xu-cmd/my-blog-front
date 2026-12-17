"use client";
import { useEffect, useState } from "react";
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox";
import { Button } from "./controls/button";
import { SearchInput } from "./controls/input";
import { Pagination } from "./controls/pagination";
import { Segmented } from "./controls/segmented";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  PopoverTitle,
} from "./ui/popover";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxTrigger,
  ComboboxList,
  ComboboxItem,
  ComboboxEmpty,
} from "./ui/combobox";
import { SlidersHorizontal, X } from "lucide-react";
import {
  ArticleRow,
  NoteRow,
  DynamicEntry,
  FeaturedArticle,
  entryMonth,
  type Listing,
} from "./ContentEntries";
export type { Summary, Listing } from "./ContentEntries";
export default function PublicList({
  resource,
  initial,
  categories = [],
  tags = [],
  fixedTag,
  featured = false,
  heading,
  description,
}: {
  resource: "post" | "note" | "dynamic";
  initial: Listing;
  categories?: string[];
  tags?: string[];
  fixedTag?: string;
  featured?: boolean;
  heading?: string;
  description?: string;
}) {
  const [state, setState] = useState(initial);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [tag, setTag] = useState(fixedTag ?? "");
  const [kind, setKind] = useState("");
  const [page, setPage] = useState(initial.current);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (
      !query &&
      !category &&
      !kind &&
      tag === (fixedTag ?? "") &&
      page === initial.current
    ) {
      setState(initial);
      setError("");
      setLoading(false);
      return;
    }
    const abort = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        current: String(page),
        pageSize: String(initial.pageSize),
        q: query,
      });
      if (category) params.set("category", category);
      if (tag) params.set("tags", tag);
      if (kind) params.set("kind", kind);
      void fetch(
        "/api/" +
          { post: "posts", note: "notes", dynamic: "dynamics" }[resource] +
          "?" +
          params,
        { signal: abort.signal },
      )
        .then(async (r) => {
          if (!r.ok) throw new Error("加载失败，请重试");
          return r.json();
        })
        .then((r) => {
          if (!abort.signal.aborted) setState(r);
        })
        .catch((e) => {
          if (!abort.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!abort.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [query, category, tag, kind, page, resource, initial, fixedTag, retry]);
  const hasFilters = Boolean(
    query || category || kind || tag !== (fixedTag ?? ""),
  );
  const lead =
    resource === "post" && featured && !hasFilters && page === 1
      ? state.data[0]
      : null;
  const rows = lead ? state.data.slice(1) : state.data;
  return (
    <div className="editorial-list" aria-busy={loading}>
      <div className="editorial-list-head">
        {heading && (
          <div className="editorial-page-heading">
            <h1>{heading}</h1>
            {description && <p>{description}</p>}
          </div>
        )}
        <div className="editorial-tools">
          <SearchInput
            className="editorial-search"
            aria-label="搜索标题或正文"
            placeholder="搜索标题或正文"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            onClear={() => {
              setQuery("");
              setPage(1);
            }}
            maxLength={200}
          />
          {(categories.length > 0 || (!fixedTag && tags.length > 0)) && (
            <Popover>
              <PopoverTrigger render={<Button />}>
                <SlidersHorizontal className="size-4" aria-hidden="true" /> 筛选
              </PopoverTrigger>
              <PopoverContent
                data-ui-overlay=""
                align="end"
                className="w-auto p-4"
              >
                <PopoverTitle className="sr-only">筛选</PopoverTitle>
                <div className="editorial-filter-panel">
                  {categories.length > 0 && (
                    <FilterSelect
                      label="分类"
                      options={categories}
                      value={category}
                      onChange={(next) => {
                        setCategory(next);
                        setPage(1);
                      }}
                    />
                  )}
                  {!fixedTag && tags.length > 0 && (
                    <FilterSelect
                      label="标签"
                      options={tags}
                      value={tag}
                      onChange={(next) => {
                        setTag(next);
                        setPage(1);
                      }}
                    />
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>
      {resource === "note" && (
        <div className="editorial-note-types">
          <Segmented
            label="笔记类型"
            value={kind}
            options={[
              { value: "", label: "全部笔记" },
              { value: "TECH", label: "技术笔记" },
              { value: "ESSAY", label: "生活随笔" },
            ]}
            onChange={(value) => {
              setKind(value);
              setPage(1);
            }}
          />
        </div>
      )}
      <div className="editorial-list-status">
        <span role="status">
          {loading ? "加载中…" : state.total + " 条内容"}
        </span>
        <Button
          variant="link"
          className={hasFilters ? undefined : "invisible"}
          disabled={!hasFilters}
          onClick={() => {
            setQuery("");
            setCategory("");
            setTag(fixedTag ?? "");
            setKind("");
            setPage(1);
          }}
        >
          清除筛选
        </Button>
      </div>
      {error && (
        <div className="editorial-error" role="alert">
          <p>{error}</p>
          <Button variant="link" onClick={() => setRetry((n) => n + 1)}>
            重新加载
          </Button>
        </div>
      )}
      {lead && (
        <>
          <FeaturedArticle item={lead} />
          {rows.length > 0 && (
            <div className="editorial-section-head">
              <h2>更多文章</h2>
              <span>按发布时间排列</span>
            </div>
          )}
        </>
      )}
      {resource === "dynamic" ? (
        <div className="editorial-timeline">
          {rows.map((item, index) => (
            <div key={item.id}>
              {(index === 0 ||
                entryMonth(rows[index - 1]) !== entryMonth(item)) && (
                <h2 className="editorial-month">{entryMonth(item)}</h2>
              )}
              <DynamicEntry item={item} />
            </div>
          ))}
        </div>
      ) : (
        rows.map((item) =>
          resource === "note" ? (
            <NoteRow key={item.id} item={item} />
          ) : (
            <ArticleRow key={item.id} item={item} />
          ),
        )
      )}
      {!state.data.length && !loading && (
        <p className="editorial-empty">没有匹配的内容</p>
      )}
      {state.pages > 1 && (
        <div className="editorial-pagination">
          <Pagination
            current={page}
            pages={state.pages}
            onChange={setPage}
            disabled={loading}
          />
        </div>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Combobox
      items={options}
      value={value || null}
      autoHighlight
      onValueChange={(next) => onChange(next ?? "")}
    >
      <ComboboxInput
        aria-label={label}
        placeholder={"全部" + label}
        showTrigger={false}
      >
        <ComboboxPrimitive.Clear
          aria-label={"清除" + label}
          className="grid size-6 shrink-0 cursor-pointer place-items-center"
        >
          <X className="size-3.5" />
        </ComboboxPrimitive.Clear>
        <ComboboxTrigger
          aria-label={"展开" + label}
          className="grid size-6 shrink-0 cursor-pointer place-items-center"
        />
      </ComboboxInput>
      <ComboboxContent data-ui-overlay="">
        <ComboboxEmpty>没有匹配的{label}</ComboboxEmpty>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
