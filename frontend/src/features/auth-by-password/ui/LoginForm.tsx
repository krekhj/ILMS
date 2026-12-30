import { signIn } from "@/entities/user";
import { Failure, LoginBody, client } from "@/shared/api";
import { ErrorBox } from "@/shared/ui";
import {
  ArrowRight,
  Clock3,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
export function LoginForm({ expired }: { expired: boolean }) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginBody>();
  const [visible, show] = useState(false),
    [error, set] = useState<Failure | null>(null);
  const [time, tick] = useState(Date.now());
  useEffect(() => {
    if (!error?.until) return;
    const t = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [error]);
  const seconds = error?.until
    ? Math.max(0, Math.ceil((Date.parse(error.until) - time) / 1000))
    : 0;
  return (
    <form
      onSubmit={handleSubmit(async (data) => {
        try {
          const me = await signIn(data);
          client.setQueryData(["auth/me"], me);
        } catch (e) {
          set(e as Failure);
          tick(Date.now());
        }
      })}
    >
      <div className="brand">
        <img src="/green.png" />
        <div>
          УОЛП<small>Учёт остатков, логистики и продаж</small>
        </div>
      </div>
      <h1>Вход в систему</h1>
      <p>Введите логин и пароль, выданные руководством.</p>
      <label>
        Логин
        <div className="withicon">
          <UserRound />
          <input
            required
            autoComplete="username"
            placeholder="Например, d.petrov…"
            {...register("login")}
          />
        </div>
      </label>
      <label>
        Пароль
        <div className="withicon">
          <LockKeyhole />
          <input
            required
            type={visible ? "text" : "password"}
            placeholder="Введите пароль…"
            autoComplete="current-password"
            {...register("password")}
          />
          <button
            type="button"
            aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
      </label>
      {seconds > 0 ? (
        <div className="notice warn">
          {error?.message}. Повторите через {Math.floor(seconds / 60)}:
          {String(seconds % 60).padStart(2, "0")}
        </div>
      ) : error?.until ? null : error ? (
        <ErrorBox error={error} />
      ) : expired ? (
        <div className="notice">Сеанс завершён. Войдите снова.</div>
      ) : null}
      <button className="primary" disabled={isSubmitting || seconds > 0}>
        Войти <ArrowRight />
      </button>
      <div className="help">
        <Info />
        Чтобы получить доступ или восстановить пароль, обратитесь к руководству.
      </div>
      <small>
        <Clock3 /> Сеанс завершится через 8 часов бездействия.
      </small>
    </form>
  );
}
