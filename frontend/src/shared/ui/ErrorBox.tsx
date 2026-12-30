export function ErrorBox({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <div role="alert" className="notice error">
      {error instanceof TypeError
        ? "Нет связи с сервером. Повторите попытку."
        : error.message}
    </div>
  );
}
