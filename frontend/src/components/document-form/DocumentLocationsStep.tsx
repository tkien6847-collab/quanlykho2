/**
 * Bước chọn vị trí cất hàng nhập: nhóm ô theo kệ, gợi ý vị trí và nhập số lượng phân bổ.
 * Sức chứa và điều kiện phù hợp được tính bởi slotOptions() trong hooks/useDocumentForm.ts.
 */
import type { DocumentFormState } from "../../hooks/useDocumentForm";
import type { SlotOption } from "./types";

// Phần giao diện được tách từ DocumentForm.tsx; dùng chung state với màn hình cha.
export default function DocumentLocationsStep({ state }: { state: DocumentFormState }) {
  const { rows, step, expandedRacks, setExpandedRacks, change, matchedProduct, slotOptions } =
    state;
  return (
    <>
      {step === "locations" && (
        <div className="space-y-5">
          <div>
            <h3 className="m-0 text-base font-semibold">Chọn vị trí nhập kho</h3>
            <p className="mt-1 text-sm text-slate-600">
              Có thể chia số lượng của một dòng hàng sang nhiều ô. Phần chưa chọn ô sẽ ghi là Chưa có vị trí.
              Vị trí đang có cùng hàng hóa được ưu tiên hiển thị trước.
            </p>
          </div>
          {rows.map((row, rowIndex) => {
            const item = matchedProduct(row.product);
            const options = slotOptions(rowIndex);
            const groups = new Map<string, SlotOption[]>();
            options.forEach((option) => {
              const group = groups.get(option.slot.maKe) ?? [];
              group.push(option);
              groups.set(option.slot.maKe, group);
            });
            const allocated = Object.values(row.allocations).reduce(
              (sum, value) => sum + Number(value || 0),
              0,
            );
            return (
              <section key={rowIndex} className="rounded-lg border border-slate-200 p-4">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="m-0 font-semibold">
                    {item?.tenHH ?? (row.productName || row.product)} · Lô {row.lot} · {row.qty} cần
                    nhập
                  </h4>
                  <span
                    className={`text-sm ${allocated === Number(row.qty) ? "text-emerald-700" : "text-amber-700"}`}
                  >
                    Đã phân bổ {allocated}/{row.qty} · Chưa có vị trí {Math.max(0, Number(row.qty) - allocated)}
                  </span>
                </div>
                <p className="mb-3 mt-0 text-sm font-medium text-indigo-700">
                  {options[0]
                    ? `Vị trí gợi ý: ${options[0].slot.maViTriCode}`
                    : item?.trangThai === "Ngừng hoạt động"
                      ? "Hàng hóa đã ngừng hoạt động. Hãy kích hoạt lại để chọn vị trí."
                      : "Không có vị trí trống phù hợp."}
                </p>
                <div className="space-y-4">
                  {Array.from(groups.entries()).map(([rack, rackOptions]) => {
                    const expansionKey = `${rowIndex}:${rack}`;
                    const expanded = expandedRacks[expansionKey] ?? false;
                    const visibleOptions = expanded
                      ? rackOptions
                      : rackOptions.filter(
                          (option, index) =>
                            index < 9 || Number(row.allocations[option.slot.maViTriCode] || 0) > 0,
                        );
                    const hiddenCount = rackOptions.length - visibleOptions.length;
                    return (
                      <section key={rack} className="rounded-md bg-slate-50 p-3">
                        <h5 className="mb-2 mt-0 text-sm font-bold">{rack}</h5>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {visibleOptions.map((option) => {
                            const code = option.slot.maViTriCode;
                            const amount = row.allocations[code] ?? "";
                            const current = Number(amount || 0);
                            const quantityLimit = Math.min(
                              option.maxForRow,
                              Math.max(0, Number(row.qty) - (allocated - current)),
                            );
                            const disabled =
                              (!option.compatible || quantityLimit === 0) && current === 0;
                            return (
                              <div
                                key={code}
                                className={`rounded-md border p-3 ${disabled ? "border-slate-200 bg-white opacity-60" : option.sameProduct ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white"}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <strong className="text-sm">{code}</strong>
                                  <label className="flex items-center gap-2 text-xs">
                                    Số lượng
                                    <input
                                      aria-label={`Số lượng ${item?.tenHH ?? row.product} tại ${code}`}
                                      className="w-20 rounded border border-slate-300 px-2 py-1"
                                      type="number"
                                      min={0}
                                      max={quantityLimit}
                                      step={1}
                                      disabled={disabled}
                                      value={amount}
                                      onChange={(event) => {
                                        const value = event.target.value;
                                        const requested = Number(value);
                                        const nextValue =
                                          value === ""
                                            ? ""
                                            : String(Math.min(requested, quantityLimit));
                                        change(rowIndex, {
                                          allocations: {
                                            ...row.allocations,
                                            [code]: nextValue,
                                          },
                                        });
                                      }}
                                    />
                                  </label>
                                </div>
                                <p className="mb-0 mt-2 text-xs text-slate-600">
                                  Còn sức chứa: {option.available}/{option.slot.sucChua}
                                </p>
                                <p className="mb-0 mt-1 text-xs text-slate-600">
                                  {option.occupied.length > 0
                                    ? option.sameProduct
                                      ? `Đang chứa ${item?.tenHH ?? row.product}`
                                      : "Đang chứa mặt hàng khác"
                                    : "Đang trống"}
                                  {!option.compatible &&
                                    option.occupied.length > 0 &&
                                    " · Không thể nhập chung"}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                        {(hiddenCount > 0 || expanded) && (
                          <button
                            type="button"
                            className="button button-secondary mt-2"
                            aria-expanded={expanded}
                            onClick={() =>
                              setExpandedRacks((current) => ({
                                ...current,
                                [expansionKey]: !expanded,
                              }))
                            }
                          >
                            {expanded ? "Thu gọn" : "Xem thêm"}
                          </button>
                        )}
                      </section>
                    );
                  })}
                  {!groups.size && (
                    <p className="m-0 text-sm text-slate-600">
                      {item?.trangThai === "Ngừng hoạt động"
                        ? "Không thể chọn vị trí cho hàng hóa đã ngừng hoạt động."
                        : "Không có vị trí khả dụng cho lô này."}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
