import { createEcoMarServer } from "./src/httpApp.js";

const port = Number(process.env.PORT || 3333);
const server = createEcoMarServer();

server.listen(port, () => {
  console.log(`EcoMar backend rodando em http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    server.service.close();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
