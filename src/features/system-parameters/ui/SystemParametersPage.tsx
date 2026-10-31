import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Button } from "@shared/ui/Button";
import { Chip, ErrorBanner } from "@shared/ui/Chip";
import { DataTable } from "@shared/ui/DataTable";
import type { Column } from "@shared/ui/DataTable";
import { Modal } from "@shared/ui/Overlay";
import {
  Field,
  SearchInput,
  Select,
  Textarea,
  TextInput,
} from "@shared/ui/form/fields";
import { Icon } from "@shared/ui/layout";
import { resolveApiErrorMessage } from "@shared/utils/api-error.utils";
import { formatDateTime } from "@shared/utils/format.utils";
import type {
  SystemParameterDataType,
  SystemParameterItem,
  CreateSystemParameterPayload,
  UpdateSystemParameterPayload,
} from "@shared/models/admin.model";
import {
  useSystemParameterMutations,
  useSystemParameters,
} from "../libs/use-system-parameters";

type DataTypeFilter = "all" | SystemParameterDataType;
type BooleanFilter = "all" | "true" | "false";

interface FormState {
  tag: string;
  value: string;
  description: string;
  module: string;
  dataType: SystemParameterDataType;
  isVisible: boolean;
  isMulti: boolean;
  defaultValue: string;
  sortOrder: string;
  isConfigWeb: boolean;
}

const TAG_PATTERN = /^[A-Z0-9_.:-]+$/;
// Core uses the default 100 KiB JSON parser limit, including base64 and both values.
const MAX_REQUEST_BYTES = 100 * 1024;
const MAX_UPLOAD_BYTES = MAX_REQUEST_BYTES;
const PAYLOAD_LIMIT_MESSAGE =
  "Tổng dữ liệu cấu hình vượt 100 KiB. Hãy giảm dung lượng tệp hoặc nội dung.";
const DATA_TYPES: SystemParameterDataType[] = [
  "string",
  "number",
  "boolean",
  "url",
  "html",
  "file",
  "image",
  "secret",
];

const DATA_TYPE_META: Record<
  SystemParameterDataType,
  {
    label: string;
    tone: "neutral" | "brand" | "info" | "success" | "warning" | "danger";
  }
> = {
  string: { label: "Văn bản", tone: "neutral" },
  number: { label: "Số", tone: "info" },
  boolean: { label: "Đúng/sai", tone: "success" },
  url: { label: "URL", tone: "brand" },
  html: { label: "HTML", tone: "warning" },
  file: { label: "Tệp", tone: "neutral" },
  image: { label: "Hình ảnh", tone: "info" },
  secret: { label: "Secret", tone: "danger" },
};

const SYSTEM_PARAMETER_MODULE_OPTIONS = [
  { value: "", label: "Không phân loại" },
  { value: "app", label: "app" },
  { value: "database", label: "database" },
  { value: "cache", label: "cache" },
  { value: "auth", label: "auth" },
  { value: "mqtt", label: "mqtt" },
  { value: "ai", label: "ai" },
  { value: "gate", label: "gate" },
  { value: "payment", label: "payment" },
  { value: "mail", label: "mail" },
  { value: "notification", label: "notification" },
  { value: "security", label: "security" },
] as const;

const EMPTY_FORM: FormState = {
  tag: "",
  value: "",
  description: "",
  module: "",
  dataType: "string",
  isVisible: true,
  isMulti: false,
  defaultValue: "",
  sortOrder: "0",
  isConfigWeb: true,
};

function normalizeTag(tag: string): string {
  return tag.trim().toUpperCase();
}

function booleanValue(value: string): string {
  return value.trim().toLowerCase() === "true" ? "true" : "false";
}

function isValidUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function valueText(
  parameter: SystemParameterItem,
  field: "value" | "defaultValue",
) {
  const masked =
    field === "value" ? parameter.valueMasked : parameter.defaultValueMasked;
  const value = field === "value" ? parameter.value : parameter.defaultValue;
  if (masked) return <span className="font-mono text-muted">********</span>;
  if (value === null || value === "")
    return <span className="text-muted">Trống</span>;
  if (parameter.dataType === "boolean") {
    return (
      <Chip tone={value === "true" ? "success" : "neutral"}>
        {value === "true" ? "Bật" : "Tắt"}
      </Chip>
    );
  }
  if (parameter.dataType === "image" && value.startsWith("data:image/")) {
    return (
      <img
        src={value}
        alt={parameter.tag}
        className="h-10 w-16 rounded-lg border border-subtle object-cover"
      />
    );
  }
  if (parameter.dataType === "file" && value.startsWith("data:")) {
    return <span className="text-sm text-body">Tệp đã tải lên</span>;
  }
  return <span className="line-clamp-2 break-all">{value}</span>;
}

function toForm(parameter: SystemParameterItem): FormState {
  const secret = parameter.dataType === "secret";
  const isBoolean = parameter.dataType === "boolean";
  return {
    tag: parameter.tag,
    value: secret
      ? ""
      : isBoolean
        ? booleanValue(parameter.value ?? "")
        : (parameter.value ?? ""),
    description: parameter.description ?? "",
    module: parameter.module ?? "",
    dataType: parameter.dataType,
    isVisible: parameter.isVisible,
    isMulti: parameter.isMulti,
    defaultValue: secret
      ? ""
      : isBoolean
        ? booleanValue(parameter.defaultValue ?? "")
        : (parameter.defaultValue ?? ""),
    sortOrder: String(parameter.sortOrder),
    isConfigWeb: parameter.isConfigWeb,
  };
}

function ToggleField({
  checked,
  label,
  hint,
  onChange,
}: {
  checked: boolean;
  label: string;
  hint: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-body">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 accent-brand"
      />
      <span className="min-w-0">
        <span className="block font-semibold text-main">{label}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
    </label>
  );
}

function DataTypeValueField({
  id,
  label,
  value,
  dataType,
  error,
  hint,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  dataType: SystemParameterDataType;
  error?: string | null;
  hint?: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fieldError = error ?? uploadError;

  const handleUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(PAYLOAD_LIMIT_MESSAGE);
      event.target.value = "";
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => onChange(String(reader.result ?? ""));
    reader.onerror = () => setUploadError("Không đọc được tệp đã chọn.");
    reader.readAsDataURL(file);
  };

  if (dataType === "boolean") {
    return (
      <Field label={label} htmlFor={id} hint={hint}>
        <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-subtle bg-page px-3 text-sm font-semibold text-body">
          <input
            id={id}
            type="checkbox"
            checked={value === "true"}
            onChange={(event) =>
              onChange(event.target.checked ? "true" : "false")
            }
            className="h-4 w-4 accent-brand"
          />
          {value === "true" ? "Bật" : "Tắt"}
        </label>
      </Field>
    );
  }

  if (dataType === "number") {
    return (
      <Field label={label} htmlFor={id} error={fieldError} hint={hint}>
        <TextInput
          id={id}
          type="number"
          step="any"
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          invalid={!!fieldError}
        />
      </Field>
    );
  }

  if (dataType === "url") {
    return (
      <Field label={label} htmlFor={id} error={fieldError} hint={hint}>
        <TextInput
          id={id}
          type="url"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder ?? "https://example.com"}
          invalid={!!fieldError}
        />
      </Field>
    );
  }

  if (dataType === "html") {
    return (
      <Field label={label} htmlFor={id} hint={hint}>
        <Textarea
          id={id}
          rows={5}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder ?? "<p>Nội dung HTML</p>"}
          className="font-mono"
        />
      </Field>
    );
  }

  if (dataType === "file" || dataType === "image") {
    const isImage = dataType === "image";
    return (
      <Field
        label={label}
        htmlFor={`${id}-upload`}
        error={fieldError}
        hint={
          hint ??
          "Tổng dữ liệu gửi tối đa 100 KiB, bao gồm cả giá trị mặc định."
        }
      >
        <div className="flex flex-col gap-2 rounded-xl border border-subtle bg-page p-3">
          <input
            id={`${id}-upload`}
            type="file"
            accept={isImage ? "image/*" : undefined}
            onChange={handleUpload}
            className="text-sm text-body file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-main"
          />
          {isImage && value.startsWith("data:image/") && (
            <img
              src={value}
              alt={label}
              className="h-28 w-full max-w-[220px] rounded-xl border border-subtle object-cover"
            />
          )}
          {value && !value.startsWith("data:image/") && (
            <span className="break-all text-xs text-muted">
              {value.startsWith("data:") ? "Đã lưu tệp dạng base64." : value}
            </span>
          )}
          {value && (
            <button
              type="button"
              onClick={() => onChange("")}
              className="self-start rounded-lg px-2 py-1 text-xs font-semibold text-danger hover:bg-danger/10"
            >
              Xóa tệp
            </button>
          )}
        </div>
      </Field>
    );
  }

  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Textarea
        id={id}
        rows={dataType === "secret" ? 3 : 4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </Field>
  );
}

// ============================================================
// SystemParametersPage - quản trị các tham số hệ thống dạng key/value.
// ============================================================
export function SystemParametersPage() {
  const {
    data: parameters = [],
    isLoading,
    isFetching,
    isError,
    error,
  } = useSystemParameters();
  const [q, setQ] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [dataTypeFilter, setDataTypeFilter] = useState<DataTypeFilter>("all");
  const [visibleFilter, setVisibleFilter] = useState<BooleanFilter>("all");
  const [configWebFilter, setConfigWebFilter] = useState<BooleanFilter>("all");
  const [editing, setEditing] = useState<SystemParameterItem | "new" | null>(
    null,
  );
  const [isSaving, setIsSaving] = useState(false);

  const modules = useMemo(
    () =>
      Array.from(
        new Set(parameters.map((p) => p.module).filter(Boolean) as string[]),
      ).sort((a, b) => a.localeCompare(b)),
    [parameters],
  );

  const filtered = useMemo(() => {
    const keyword = q.trim().toLowerCase();
    return parameters.filter((p) => {
      const matchesKeyword =
        !keyword ||
        [p.tag, p.module, p.description, p.dataType]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(keyword));
      const matchesModule = moduleFilter === "all" || p.module === moduleFilter;
      const matchesType =
        dataTypeFilter === "all" || p.dataType === dataTypeFilter;
      const matchesVisible =
        visibleFilter === "all" || p.isVisible === (visibleFilter === "true");
      const matchesConfigWeb =
        configWebFilter === "all" ||
        p.isConfigWeb === (configWebFilter === "true");
      return (
        matchesKeyword &&
        matchesModule &&
        matchesType &&
        matchesVisible &&
        matchesConfigWeb
      );
    });
  }, [
    configWebFilter,
    dataTypeFilter,
    moduleFilter,
    parameters,
    q,
    visibleFilter,
  ]);

  const columns = useMemo<Column<SystemParameterItem>[]>(
    () => [
      {
        key: "tag",
        header: "Tag",
        cell: (p) => (
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-mono text-xs font-semibold text-main">
              {p.tag}
            </span>
            <span className="line-clamp-1 text-xs text-muted">
              {p.description ?? "Chưa có mô tả"}
            </span>
          </div>
        ),
        className: "min-w-[240px]",
      },
      {
        key: "value",
        header: "Giá trị",
        cell: (p) => valueText(p, "value"),
        className: "max-w-[280px]",
      },
      {
        key: "module",
        header: "Module",
        cell: (p) =>
          p.module ? (
            <Chip>{p.module}</Chip>
          ) : (
            <span className="text-muted">Không phân loại</span>
          ),
      },
      {
        key: "type",
        header: "Kiểu",
        cell: (p) => (
          <Chip tone={DATA_TYPE_META[p.dataType].tone}>
            {DATA_TYPE_META[p.dataType].label}
          </Chip>
        ),
      },
      {
        key: "flags",
        header: "Trạng thái",
        cell: (p) => (
          <div className="flex flex-wrap gap-1.5">
            <Chip tone={p.isVisible ? "success" : "neutral"}>
              {p.isVisible ? "Hiển thị" : "Ẩn"}
            </Chip>
            <Chip tone={p.isConfigWeb ? "info" : "neutral"}>
              {p.isConfigWeb ? "Config web" : "Không web"}
            </Chip>
            {p.isMulti && <Chip tone="warning">Nhiều giá trị</Chip>}
          </div>
        ),
        className: "min-w-[210px]",
      },
      {
        key: "sort",
        header: "STT",
        align: "right",
        cell: (p) => p.sortOrder,
      },
      {
        key: "updated",
        header: "Cập nhật",
        cell: (p) => (
          <span className="text-xs text-muted">
            {p.updatedAt
              ? formatDateTime(p.updatedAt)
              : formatDateTime(p.createdAt)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput
          value={q}
          onChange={setQ}
          placeholder="Tìm theo tag, module, mô tả..."
          className="min-w-[220px] flex-[1_1_260px]"
        />
        <Select
          aria-label="Lọc module"
          className="w-[180px]"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
        >
          <option value="all">Tất cả module</option>
          {modules.map((module) => (
            <option key={module} value={module}>
              {module}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Lọc kiểu dữ liệu"
          className="w-[190px]"
          value={dataTypeFilter}
          onChange={(e) => setDataTypeFilter(e.target.value as DataTypeFilter)}
        >
          <option value="all">Tất cả kiểu dữ liệu</option>
          {DATA_TYPES.map((type) => (
            <option key={type} value={type}>
              {DATA_TYPE_META[type].label}
            </option>
          ))}
        </Select>
        <Select
          aria-label="Lọc hiển thị"
          className="w-[170px]"
          value={visibleFilter}
          onChange={(e) => setVisibleFilter(e.target.value as BooleanFilter)}
        >
          <option value="all">Tất cả hiển thị</option>
          <option value="true">Đang hiển thị</option>
          <option value="false">Đang ẩn</option>
        </Select>
        <Select
          aria-label="Lọc cấu hình web"
          className="w-[180px]"
          value={configWebFilter}
          onChange={(e) => setConfigWebFilter(e.target.value as BooleanFilter)}
        >
          <option value="all">Tất cả config web</option>
          <option value="true">Cho phép config web</option>
          <option value="false">Không config web</option>
        </Select>
        <Button
          leftIcon={<Icon name="plus" size={16} />}
          onClick={() => {
            if (!isSaving) setEditing("new");
          }}
          disabled={isSaving}
          className="shrink-0 whitespace-nowrap !h-10 !w-auto !px-3"
        >
          Thêm
        </Button>
      </div>

      <ErrorBanner message={isError ? resolveApiErrorMessage(error) : null} />

      <DataTable
        columns={columns}
        rows={filtered}
        rowKey={(row) => row.id}
        onRowClick={(row) => {
          if (!isSaving) setEditing(row);
        }}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyText="Không có cấu hình nào được tìm thấy."
        minWidth={1080}
      />

      <SystemParameterModal
        value={editing}
        parameters={parameters}
        onClose={() => setEditing(null)}
        onSavingChange={setIsSaving}
      />
    </div>
  );
}

function SystemParameterModal({
  value,
  parameters,
  onClose,
  onSavingChange,
}: {
  value: SystemParameterItem | "new" | null;
  parameters: SystemParameterItem[];
  onClose: () => void;
  onSavingChange: (saving: boolean) => void;
}) {
  const { create, update } = useSystemParameterMutations();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const editing = value && value !== "new" ? value : null;
  const mutation = editing ? update : create;
  const submitting = useRef(false);
  const isPending = create.isPending || update.isPending;
  const close = () => {
    if (!submitting.current && !isPending) onClose();
  };

  useEffect(() => {
    if (!value) return;
    setForm(editing ? toForm(editing) : EMPTY_FORM);
    create.reset();
    update.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editing?.id]);

  const normalizedTag = normalizeTag(form.tag);
  const duplicate = parameters.some(
    (parameter) =>
      parameter.tag === normalizedTag && parameter.id !== editing?.id,
  );
  const sortOrder = Number(form.sortOrder || 0);
  const tagError = !normalizedTag
    ? "Tag là bắt buộc."
    : normalizedTag.length > 100
      ? "Tag tối đa 100 ký tự."
      : !TAG_PATTERN.test(normalizedTag)
        ? "Chỉ cho phép A-Z, 0-9, _, ., :, -."
        : duplicate
          ? "Tag đã tồn tại."
          : null;
  const sortError =
    Number.isInteger(sortOrder) && sortOrder >= 0
      ? null
      : "Thứ tự phải là số nguyên không âm.";
  const valueError =
    form.dataType === "number" &&
    (!form.value.trim() || !Number.isFinite(Number(form.value)))
      ? "Giá trị phải là số hợp lệ."
      : form.dataType === "url" && !isValidUrl(form.value)
        ? "URL không hợp lệ."
        : null;
  const defaultValueError =
    form.dataType === "number" &&
    form.defaultValue.trim() &&
    !Number.isFinite(Number(form.defaultValue))
      ? "Giá trị mặc định phải là số hợp lệ."
      : form.dataType === "url" && !isValidUrl(form.defaultValue)
        ? "URL mặc định không hợp lệ."
        : null;
  const moduleError =
    form.module.trim().length > 50 ? "Module tối đa 50 ký tự." : null;

  const createPayload: CreateSystemParameterPayload = {
    tag: normalizedTag,
    value: form.dataType === "boolean" ? booleanValue(form.value) : form.value,
    description: form.description.trim(),
    module: form.module.trim(),
    dataType: form.dataType,
    isVisible: form.isVisible,
    isMulti: form.isMulti,
    sortOrder,
    isConfigWeb: form.isConfigWeb,
  };
  if (form.defaultValue !== "") {
    createPayload.defaultValue =
      form.dataType === "boolean"
        ? booleanValue(form.defaultValue)
        : form.defaultValue;
  }
  const updatePayload: UpdateSystemParameterPayload = { ...createPayload };
  if (form.dataType === "secret") {
    if (!form.value.trim()) delete updatePayload.value;
    if (!form.defaultValue.trim()) delete updatePayload.defaultValue;
  } else {
    updatePayload.defaultValue =
      form.dataType === "boolean"
        ? booleanValue(form.defaultValue)
        : form.defaultValue;
  }
  const requestPayload = editing ? updatePayload : createPayload;
  const payloadError =
    new TextEncoder().encode(JSON.stringify(requestPayload)).byteLength >
    MAX_REQUEST_BYTES
      ? PAYLOAD_LIMIT_MESSAGE
      : null;
  const valid =
    !tagError &&
    !sortError &&
    !valueError &&
    !defaultValueError &&
    !moduleError &&
    !payloadError;

  const setDataType = (dataType: SystemParameterDataType) => {
    setForm({
      ...form,
      dataType,
      value: dataType === "boolean" ? booleanValue(form.value) : form.value,
      defaultValue:
        dataType === "boolean"
          ? booleanValue(form.defaultValue)
          : form.defaultValue,
      isVisible: dataType === "secret" ? false : form.isVisible,
      isConfigWeb: dataType === "secret" ? false : form.isConfigWeb,
    });
  };

  const submit = () => {
    if (!valid || submitting.current || isPending) return;
    submitting.current = true;
    onSavingChange(true);
    const callbacks = {
      onSuccess: onClose,
      onSettled: () => {
        submitting.current = false;
        onSavingChange(false);
      },
    };
    if (editing) {
      update.mutate({ id: editing.id, payload: updatePayload }, callbacks);
    } else {
      create.mutate(createPayload, callbacks);
    }
  };

  return (
    <Modal
      open={value !== null}
      onClose={close}
      title={editing ? `Sửa ${editing.tag}` : "Thêm tham số hệ thống"}
      subtitle={
        editing?.dataType === "secret"
          ? "Secret đang được che; để trống giá trị nếu không muốn thay đổi."
          : undefined
      }
      width="lg"
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={isPending}>
            Hủy
          </Button>
          <Button
            onClick={submit}
            isLoading={mutation.isPending}
            disabled={!valid || isPending}
          >
            {editing ? "Lưu thay đổi" : "Tạo tham số"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <ErrorBanner message={payloadError} />
        <ErrorBanner
          message={
            mutation.isError ? resolveApiErrorMessage(mutation.error) : null
          }
        />

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Tag" required htmlFor="sp-tag" error={tagError}>
            <TextInput
              id="sp-tag"
              maxLength={100}
              value={form.tag}
              onChange={(event) =>
                setForm({ ...form, tag: event.target.value.toUpperCase() })
              }
              placeholder="JWT_ACCESS_EXPIRES_IN"
              invalid={!!tagError}
            />
          </Field>
          <Field label="Module" htmlFor="sp-module" error={moduleError}>
            <Select
              id="sp-module"
              value={form.module}
              onChange={(event) =>
                setForm({ ...form, module: event.target.value })
              }
            >
              {form.module &&
                !SYSTEM_PARAMETER_MODULE_OPTIONS.some(
                  (module) => module.value === form.module,
                ) && <option value={form.module}>{form.module}</option>}
              {SYSTEM_PARAMETER_MODULE_OPTIONS.map((module) => (
                <option key={module.value || "none"} value={module.value}>
                  {module.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Kiểu dữ liệu" required htmlFor="sp-data-type">
            <Select
              id="sp-data-type"
              value={form.dataType}
              onChange={(event) =>
                setDataType(event.target.value as SystemParameterDataType)
              }
            >
              {DATA_TYPES.map((type) => (
                <option key={type} value={type}>
                  {DATA_TYPE_META[type].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Thứ tự" htmlFor="sp-sort" error={sortError}>
            <TextInput
              id="sp-sort"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={form.sortOrder}
              onChange={(event) =>
                setForm({
                  ...form,
                  sortOrder: event.target.value,
                })
              }
              invalid={!!sortError}
            />
          </Field>
          <DataTypeValueField
            id="sp-value"
            label="Giá trị"
            dataType={form.dataType}
            value={form.value}
            error={valueError}
            hint={
              editing && form.dataType === "secret"
                ? "Để trống để giữ secret hiện tại."
                : undefined
            }
            placeholder={
              form.dataType === "secret" && editing
                ? "********"
                : "Giá trị cấu hình"
            }
            onChange={(next) =>
              setForm((current) => ({ ...current, value: next }))
            }
          />
          <DataTypeValueField
            id="sp-default-value"
            label="Giá trị mặc định"
            dataType={form.dataType}
            value={form.defaultValue}
            error={defaultValueError}
            hint={
              editing && form.dataType === "secret"
                ? "Để trống để giữ default secret hiện tại."
                : undefined
            }
            placeholder={
              form.dataType === "secret" && editing
                ? "********"
                : "Mặc định bằng giá trị cấu hình nếu để trống khi tạo mới"
            }
            onChange={(next) =>
              setForm((current) => ({ ...current, defaultValue: next }))
            }
          />
          <Field
            label="Mô tả"
            htmlFor="sp-description"
            className="md:col-span-2"
          >
            <Textarea
              id="sp-description"
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
              placeholder="Mô tả mục đích và cách sử dụng tham số"
            />
          </Field>
        </div>

        <div className="grid gap-3 border-t border-subtle pt-4 md:grid-cols-3">
          <ToggleField
            checked={form.isVisible}
            onChange={(checked) => setForm({ ...form, isVisible: checked })}
            label="Hiển thị"
            hint="Cho phép hiển thị trong màn quản trị."
          />
          <ToggleField
            checked={form.isConfigWeb}
            onChange={(checked) => setForm({ ...form, isConfigWeb: checked })}
            label="Cấu hình web"
            hint="Đánh dấu tham số có thể cấu hình trên web."
          />
          <ToggleField
            checked={form.isMulti}
            onChange={(checked) => setForm({ ...form, isMulti: checked })}
            label="Nhiều giá trị"
            hint="Giá trị có nhiều phần tử, ví dụ danh sách origin."
          />
        </div>
      </div>
    </Modal>
  );
}
