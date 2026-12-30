import { getSession } from "@/entities/user";
import { Login } from "@/pages/login";
import { Failure, activity, client } from "@/shared/api";
import { ErrorBox } from "@/shared/ui";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Workspace } from "./providers/Workspace";
export function App() {
  const [expired, set] = useState(false);
  const me = useQuery({
    queryKey: ["auth/me"],
    queryFn: () =>
      getSession().catch((e: Failure) => {
        if (e.message.includes("Войдите") || e.message.includes("Сеанс"))
          return null;
        throw e;
      }),
    staleTime: Infinity,
  });
  useEffect(() => {
    function expire() {
      set(true);
      client.setQueryData(["auth/me"], null);
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth/me" });
    }
    window.addEventListener("expired", expire);
    const timer = setInterval(() => {
      if (me.data && Date.now() - activity() >= 28800000) expire();
    }, 5000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("expired", expire);
    };
  }, [me.data]);
  if (me.error) return <ErrorBox error={me.error} />;
  if (me.isPending) return null;
  return me.data ? <Workspace me={me.data} /> : <Login expired={expired} />;
}
