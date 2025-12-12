const express = require('express');
const cors = require('cors');
const { RouterOSAPI } = require('node-routeros');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// ✅ اختبار اتصال ميكروتيك
app.post('/api/mikrotik/test-connection', async (req, res) => {
  const { host, port, username, password } = req.body;

  if (!host || !username || !password) {
    return res.status(400).json({ success: false, error: "Missing credentials" });
  }

  const client = new RouterOSAPI({
    host,
    port: Number(port || 8728),
    user: username,
    password: password,
    timeout: 5,
  });

  try {
    await client.connect();
    const data = await client.write("/system/resource/print");
    await client.close();

    return res.json({
      success: true,
      message: "Connected successfully via RouterOS API",
      data,
    });
  } catch (err) {
    console.error("Error:", err.message);
    return res.status(500).json({
      success: false,
      error: err.message || "Connection failed",
    });
  }
});

// ✅ توليد كارت جديد من الميكروتيك (Hotspot / User-Manager)
app.post('/api/mikrotik/generate-user', async (req, res) => {
  const { host, port, username, password, profile, type } = req.body;

  if (!host || !username || !password || !profile) {
    return res.status(400).json({ success: false, error: "Missing fields" });
  }

  const conn = new RouterOSAPI({
    host,
    port: Number(port || 8728),
    user: username,
    password: password,
    timeout: 5000,
  });

  try {
    await conn.connect();

    const name = "v" + Date.now().toString().slice(-6);
    const pass = Math.random().toString(36).substring(2, 8);

    if (type === "user-manager") {
      await conn.write("/tool/user-manager/user/add", [
        "=customer=admin",
        `=username=${name}`,
        `=password=${pass}`,
        `=profile=${profile}`,
      ]);
    } else {
      await conn.write("/ip/hotspot/user/add", [
        `=name=${name}`,
        `=password=${pass}`,
        `=profile=${profile}`,
      ]);
    }

    await conn.close();

    return res.json({
      success: true,
      data: { name, password: pass },
    });
  } catch (err) {
    console.error("Proxy Error:", err.message);
    return res.status(500).json({ success: false, error: err.message || "Failed" });
  }
});

// ✅ صفحة فحص البروكسي
app.get('/', (req, res) => {
  res.json({ status: "proxy ok" });
});

app.listen(PORT, () => {
  console.log("Proxy running on port", PORT);
});
