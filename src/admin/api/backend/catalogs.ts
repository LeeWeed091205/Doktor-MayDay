import { AdminFieldError, translateErrors } from '@/admin/api/backend/errors';
import type {
  CreateMedicineRequest,
  MedicineResponse,
  TestTypeResponse,
  WhealCharacteristicResponse,
} from '@/shared/api/generated/schema';
import * as catalogsService from '@/shared/api/services/catalogs';

// A11 "Danh mục y khoa" (task 5.4): medicines, provocation test types and wheal characteristics. The three list APIs return a
// bare array (no paging, no keyword), so the screen filters on the phone. The forms hold strings; this module checks them and
// turns them into the request bodies.

export type MedicalCatalogKind = 'medicines' | 'test-types' | 'wheals';

/** One row of a catalog, with the form values to edit it. */
export type MedicalCatalogRow = {
  id: string;
  title: string;
  subtitle: string;
  values: Record<string, string>;
};

/** Shown when a medicine has no treatment group. */
export const NO_TREATMENT_GROUP = 'Chưa phân nhóm';

// The backend accepts exactly these values (without marks); the form shows the label.
type TreatmentGroup = NonNullable<CreateMedicineRequest['treatment_group']>;

const TREATMENT_GROUPS: { value: TreatmentGroup; label: string }[] = [
  { value: 'Khang histamine H1 TH2', label: 'Kháng histamine H1 thế hệ 2' },
  { value: 'Sinh hoc/dich', label: 'Sinh học / thuốc đích' },
  { value: 'Uc che mien dich', label: 'Ức chế miễn dịch' },
  { value: 'Corticosteroid toan than', label: 'Corticosteroid toàn thân' },
  { value: 'Khac', label: 'Khác' },
];

export const TREATMENT_GROUP_OPTIONS: readonly string[] = [NO_TREATMENT_GROUP, ...TREATMENT_GROUPS.map((group) => group.label)];

function groupLabel(value: string | null | undefined): string {
  if (value == null || value === '') {
    return NO_TREATMENT_GROUP;
  }
  return TREATMENT_GROUPS.find((group) => group.value === value)?.label ?? value;
}

function groupValue(label: string): TreatmentGroup | undefined {
  return TREATMENT_GROUPS.find((group) => group.label === label)?.value;
}

const MEDICINE_CODE = /^[A-Za-z0-9_-]{1,50}$/;

function required(values: Record<string, string>, key: string, message: string, fields: Record<string, string>): string {
  const value = (values[key] ?? '').trim();
  if (value === '') {
    fields[key] = message;
  }
  return value;
}

function throwIfAny(fields: Record<string, string>): void {
  if (Object.keys(fields).length > 0) {
    throw new AdminFieldError(fields);
  }
}

function optional(value: string | undefined): string | undefined {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? undefined : trimmed;
}

// --- Rows ---------------------------------------------------------------------------------------------------------------

function medicineRow(dto: MedicineResponse): MedicalCatalogRow {
  const code = dto.medicine_id ?? '';
  const ingredient = dto.active_ingredient ?? '';
  return {
    id: code,
    title: dto.medicine_name ?? code,
    subtitle: [code, ingredient, groupLabel(dto.treatment_group)].filter((part) => part !== '').join(' · '),
    values: {
      code,
      name: dto.medicine_name ?? '',
      ingredient,
      group: groupLabel(dto.treatment_group),
    },
  };
}

/** 5 -> "5", 2.5 -> "2,5". */
function formatDuration(value: number | null | undefined): string {
  if (value == null) {
    return '';
  }
  return String(Number(value)).replace('.', ',');
}

function testTypeRow(dto: TestTypeResponse): MedicalCatalogRow {
  const duration = formatDuration(dto.standard_duration);
  const method = dto.procedure_method ?? '';
  return {
    id: String(dto.test_type_id ?? ''),
    title: dto.test_type_name ?? '',
    subtitle: [duration ? `${duration} phút` : '', method].filter((part) => part !== '').join(' · ') || 'Chưa có mô tả',
    values: { name: dto.test_type_name ?? '', method, duration },
  };
}

function whealRow(dto: WhealCharacteristicResponse): MedicalCatalogRow {
  const description = dto.description ?? '';
  return {
    id: String(dto.wheal_characteristic_id ?? ''),
    title: dto.characteristic_name ?? '',
    subtitle: description || 'Chưa có mô tả',
    values: { name: dto.characteristic_name ?? '', description },
  };
}

function byTitle(a: MedicalCatalogRow, b: MedicalCatalogRow): number {
  return a.title.localeCompare(b.title);
}

export async function listMedicalCatalog(kind: MedicalCatalogKind): Promise<MedicalCatalogRow[]> {
  if (kind === 'medicines') {
    return (await catalogsService.getMedicines()).map(medicineRow).sort(byTitle);
  }
  if (kind === 'test-types') {
    return (await catalogsService.getTestTypes()).map(testTypeRow).sort(byTitle);
  }
  return (await catalogsService.getWhealCharacteristics()).map(whealRow).sort(byTitle);
}

// --- Save -----------------------------------------------------------------------------------------------------------------

async function saveMedicine(values: Record<string, string>, id: string | undefined): Promise<void> {
  const fields: Record<string, string> = {};
  const name = required(values, 'name', 'Nhập tên thuốc.', fields);
  const code = id ?? required(values, 'code', 'Nhập mã thuốc.', fields);
  if (!id && code !== '' && !MEDICINE_CODE.test(code)) {
    fields.code = 'Mã chỉ gồm chữ không dấu, số, "-" và "_", tối đa 50 ký tự.';
  }
  throwIfAny(fields);

  const body = {
    medicine_name: name,
    active_ingredient: optional(values.ingredient),
    treatment_group: groupValue(values.group ?? ''),
  };
  const messages = {
    RESOURCE_CONFLICT: { field: 'code', message: 'Mã thuốc này đã có trong danh mục.' },
  };
  if (id) {
    await translateErrors(catalogsService.updateMedicine({ params: { medicine_id: id }, body }), messages);
  } else {
    await translateErrors(catalogsService.createMedicine({ body: { medicine_id: code, ...body } }), messages);
  }
}

/** "2,5" or "2.5" -> 2.5; blank -> undefined; anything else -> NaN. */
function parseDuration(text: string | undefined): number | undefined {
  const trimmed = (text ?? '').trim();
  if (trimmed === '') {
    return undefined;
  }
  return /^\d+([.,]\d{1,2})?$/.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
}

async function saveTestType(values: Record<string, string>, id: string | undefined): Promise<void> {
  const fields: Record<string, string> = {};
  const name = required(values, 'name', 'Nhập tên nghiệm pháp.', fields);
  const duration = parseDuration(values.duration);
  if (duration !== undefined && Number.isNaN(duration)) {
    fields.duration = 'Nhập số phút, ví dụ 5 hoặc 2,5.';
  }
  throwIfAny(fields);

  const body = { test_type_name: name, procedure_method: optional(values.method), standard_duration: duration };
  const messages = {
    TEST_TYPE_ALREADY_EXISTS: { field: 'name', message: 'Đã có nghiệm pháp cùng tên.' },
  };
  if (id) {
    await translateErrors(catalogsService.updateTestType({ params: { test_type_id: Number(id) }, body }), messages);
  } else {
    await translateErrors(catalogsService.createTestType({ body }), messages);
  }
}

async function saveWheal(values: Record<string, string>, id: string | undefined): Promise<void> {
  const fields: Record<string, string> = {};
  const name = required(values, 'name', 'Nhập tên đặc điểm.', fields);
  throwIfAny(fields);

  const body = { characteristic_name: name, description: optional(values.description) };
  const messages = {
    RESOURCE_CONFLICT: { field: 'name', message: 'Đã có đặc điểm cùng tên.' },
  };
  if (id) {
    await translateErrors(
      catalogsService.updateWhealCharacteristic({ params: { characteristic_id: Number(id) }, body }),
      messages,
    );
  } else {
    await translateErrors(catalogsService.createWhealCharacteristic({ body }), messages);
  }
}

/** Creates the row when `id` is undefined, else updates it. Field problems are thrown as `AdminFieldError`. */
export function saveMedicalCatalogItem(
  kind: MedicalCatalogKind,
  values: Record<string, string>,
  id?: string,
): Promise<void> {
  if (kind === 'medicines') {
    return saveMedicine(values, id);
  }
  if (kind === 'test-types') {
    return saveTestType(values, id);
  }
  return saveWheal(values, id);
}

// --- Delete ---------------------------------------------------------------------------------------------------------------

export async function deleteMedicalCatalogItem(kind: MedicalCatalogKind, id: string): Promise<void> {
  if (kind === 'medicines') {
    await translateErrors(catalogsService.deleteMedicine({ params: { medicine_id: id } }), {
      RESOURCE_CONFLICT: 'Thuốc này đã được kê trong đơn thuốc nên không xoá được.',
    });
    return;
  }
  if (kind === 'test-types') {
    await translateErrors(catalogsService.deleteTestType({ params: { test_type_id: Number(id) } }), {
      TEST_TYPE_IN_USE: 'Nghiệm pháp này đã có kết quả test nên không xoá được.',
    });
    return;
  }
  await translateErrors(catalogsService.deleteWhealCharacteristic({ params: { characteristic_id: Number(id) } }), {
    RESOURCE_CONFLICT: 'Đặc điểm này đang được dùng trong mô tả tổn thương nên không xoá được.',
  });
}
