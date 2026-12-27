import { connectDB } from "./config/db.js";
import { createAuth } from "./config/auth.js";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

async function bootstrap() {
  const { db } = await connectDB();
  const auth = createAuth(db);
  const app = createApp(auth);

  app.listen(env.PORT, () => {
    console.log(`PixelMart Server running on http://localhost:${env.PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
