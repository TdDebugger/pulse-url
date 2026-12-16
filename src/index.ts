import { createApp } from "./app";

const PORT = Number(process.env.PORT ?? 3000);
const { app } = createApp();

app.listen(PORT, () => {
    console.log(`Pulse-URL running on http://localhost:${PORT}`);
});