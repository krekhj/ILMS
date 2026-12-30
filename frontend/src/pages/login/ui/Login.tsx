import styles from "./Login.module.css";
import { LoginForm } from "@/features/auth-by-password";
import { ChartLine, Check, Warehouse } from "lucide-react";
export function Login({ expired }: { expired: boolean }) {
  return (
    <main className={styles.login}>
      <section className={styles.hero}>
        <div className={styles.art} />
        <div className={styles.pitch}>
          <h1>
            Остатки, ставки и продажи
            <br />
            сельхозпродукции
            <br />в одном окне
          </h1>
          <p>Учёт товара по поставщикам, культурам и точкам погрузки.</p>
          {[
            [
              <Warehouse />,
              "Остатки по каждой точке",
              "Общий объём, резерв и доступный остаток",
            ],
            [
              <Check />,
              "Контроль качества",
              "Фактические показатели и отклонения от норм",
            ],
            [
              <ChartLine />,
              "История закупочных цен",
              "Дата цены, время изменения и автор",
            ],
          ].map(([icon, title, sub], i) => (
            <div className="benefit" key={i}>
              <i>{icon}</i>
              <div>
                <b>{title}</b>
                <small>{sub}</small>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section className="signin">
        <LoginForm expired={expired} />
        <span>УОЛП · Версия 1.0 · MVP</span>
      </section>
    </main>
  );
}
