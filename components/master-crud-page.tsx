"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createItem, fetchList, removeItem, updateItem } from "@/lib/api";

type Primitive = string | number;

type SelectOption = {
  label: string;
  value: Primitive;
};

type FieldDefinition = {
  name: string;
  label: string;
  type: "text" | "number" | "select";
  required?: boolean;
  options?: SelectOption[];
};

type ColumnDefinition = {
  key: string;
  label: string;
};

type CrudEntity = {
  id: number;
  [key: string]: unknown;
};

type Props = {
  title: string;
  entityLabel: string;
  endpoint: string;
  fields: FieldDefinition[];
  columns: ColumnDefinition[];
};

function buildInitialFormState(fields: FieldDefinition[]) {
  return fields.reduce<Record<string, string>>((acc, field) => {
    acc[field.name] = "";
    return acc;
  }, {});
}

export default function MasterCrudPage({
  title,
  entityLabel,
  endpoint,
  fields,
  columns,
}: Props) {
  const [items, setItems] = useState<CrudEntity[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"latest" | "oldest">("latest");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formState, setFormState] = useState<Record<string, string>>(
    buildInitialFormState(fields),
  );

  const optionLabelLookup = useMemo(() => {
    const lookup = new Map<string, Map<Primitive, string>>();

    fields.forEach((field) => {
      if (field.type !== "select") {
        return;
      }

      const map = new Map<Primitive, string>();
      field.options?.forEach((option) => {
        map.set(option.value, option.label);
      });
      lookup.set(field.name, map);
    });

    return lookup;
  }, [fields]);

  async function loadData() {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchList<CrudEntity>(endpoint);
      setItems(data);
    } catch (loadError) {
      const message =
        loadError instanceof Error ? loadError.message : "Failed to load data";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  function resetForm() {
    setFormState(buildInitialFormState(fields));
    setEditingId(null);
  }

  function handleInputChange(fieldName: string, value: string) {
    setFormState((prev) => ({ ...prev, [fieldName]: value }));
  }

  function normalizePayload() {
    const payload: Record<string, Primitive> = {};

    fields.forEach((field) => {
      const raw = formState[field.name];
      payload[field.name] = field.type === "number" ? Number(raw) : raw;
    });

    return payload;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    try {
      const payload = normalizePayload();

      if (editingId === null) {
        await createItem(endpoint, payload);
      } else {
        await updateItem(`${endpoint}/${editingId}`, payload);
      }

      resetForm();
      await loadData();
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Unable to save record";
      setError(message);
    }
  }

  function handleEdit(item: CrudEntity) {
    const nextState = buildInitialFormState(fields);

    fields.forEach((field) => {
      const value = item[field.name];
      nextState[field.name] = value === undefined || value === null ? "" : String(value);
    });

    setFormState(nextState);
    setEditingId(item.id);
  }

  async function handleDelete(id: number) {
    setError(null);

    try {
      await removeItem(`${endpoint}/${id}`);
      await loadData();
    } catch (deleteError) {
      const message =
        deleteError instanceof Error
          ? deleteError.message
          : "Unable to delete record";
      setError(message);
    }
  }

  const toDisplayValue = useCallback(
    (columnKey: string, rawValue: unknown): string => {
      if (rawValue === undefined || rawValue === null || rawValue === "") {
        return "-";
      }

      const labelMap = optionLabelLookup.get(columnKey);
      if (labelMap && labelMap.has(rawValue as Primitive)) {
        return labelMap.get(rawValue as Primitive) ?? String(rawValue);
      }

      return String(rawValue);
    },
    [optionLabelLookup],
  );

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const base = items.filter((item) => {
      if (!normalizedSearch) {
        return true;
      }

      const matchesId = String(item.id).includes(normalizedSearch);
      const matchesColumns = columns.some((column) => {
        const displayValue = toDisplayValue(column.key, item[column.key]).toLowerCase();
        return displayValue.includes(normalizedSearch);
      });

      return matchesId || matchesColumns;
    });

    return [...base].sort((a, b) =>
      sortBy === "latest" ? b.id - a.id : a.id - b.id,
    );
  }, [items, searchTerm, sortBy, columns, toDisplayValue]);

  return (
    <section className="page stack">
      <header className="page-header">
        <h1>{title}</h1>
        <p>
          Smart CRUD view with search, sorting, and quick record insights for{" "}
          {entityLabel.toLowerCase()} management.
        </p>
      </header>

      {error ? <p className="status error">{error}</p> : null}
      {loading ? <p className="status info">Loading...</p> : null}

      <section className="metrics">
        <article className="metric">
          Total Records
          <b>{items.length}</b>
        </article>
        <article className="metric">
          Filtered Records
          <b>{filteredItems.length}</b>
        </article>
        <article className="metric">
          Mode
          <b>{editingId === null ? "Create" : `Editing #${editingId}`}</b>
        </article>
      </section>

      <div className="panel">
        <h2>{editingId === null ? `Create ${entityLabel}` : `Edit ${entityLabel}`}</h2>

        <form className="stack" onSubmit={handleSubmit}>
          <div className="form-grid">
            {fields.map((field) => (
              <div key={field.name} className="form-control">
                <label htmlFor={field.name}>{field.label}</label>

                {field.type === "select" ? (
                  <select
                    id={field.name}
                    value={formState[field.name] ?? ""}
                    onChange={(event) =>
                      handleInputChange(field.name, event.target.value)
                    }
                    required={field.required}
                  >
                    <option value="">Select</option>
                    {(field.options ?? []).map((option) => (
                      <option key={String(option.value)} value={String(option.value)}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={field.name}
                    type={field.type}
                    value={formState[field.name] ?? ""}
                    onChange={(event) =>
                      handleInputChange(field.name, event.target.value)
                    }
                    required={field.required}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="actions">
            <button type="submit">{editingId === null ? "Create" : "Update"}</button>
            <button type="button" className="secondary" onClick={resetForm}>
              Reset
            </button>
          </div>
        </form>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>{entityLabel} Records</h2>
          <div className="toolbar">
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder={`Search ${entityLabel.toLowerCase()}...`}
            />
            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(event.target.value as "latest" | "oldest")
              }
            >
              <option value="latest">Sort: Latest First</option>
              <option value="oldest">Sort: Oldest First</option>
            </select>
            <button type="button" className="light" onClick={() => void loadData()}>
              Refresh
            </button>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                {columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.id}</td>
                  {columns.map((column) => (
                    <td key={column.key}>
                      {toDisplayValue(column.key, item[column.key])}
                    </td>
                  ))}
                  <td>
                    <div className="actions">
                      <button
                        type="button"
                        className="light"
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="danger"
                        onClick={() => void handleDelete(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2}>No records found for this filter.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
