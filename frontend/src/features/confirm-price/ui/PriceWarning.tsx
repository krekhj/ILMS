import { Failure } from "@/shared/api";
import { Modal } from "@/shared/ui";
export function PriceWarning({
  warning,
  close,
  confirm,
}: {
  warning: Failure;
  close: () => void;
  confirm: (token?: string) => void;
}) {
  return (
    <Modal title="Проверьте закупочную цену" close={() => close()}>
      <div className="notice warn">{warning.message}</div>
      <div className="actions end">
        <button type="button" onClick={() => close()}>
          Исправить
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            close();
            confirm(warning.token);
          }}
        >
          Подтвердить цену
        </button>
      </div>
    </Modal>
  );
}
