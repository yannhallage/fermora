import { app } from "./app.js";
import { env } from "./config/env.js";

const server = app.listen(env.PORT, () => {
  console.log(`FERMORA disponible sur ${env.APP_URL}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    server.close((error) => {
      if (error) {
        console.error("Arrêt du serveur impossible", error);
        process.exitCode = 1;
      }
    });
  });
}
