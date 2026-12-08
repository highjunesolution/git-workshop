# Workshop 13: Git + Node.js / Express

> นำ Git workflow มาใช้กับ API จริง ตั้งแต่เลือกไฟล์เข้า Git จัดการ dependency และ config ไปจนถึงเปิด Pull Request

จาก Workshop 12 เราทำงานผ่าน **Feature Branch → Commit → Push → Pull Request → Review → Merge** ได้แล้ว บทนี้จะนำ workflow เดิมมาใช้กับโปรเจกต์ Node.js / Express โดยเน้นไฟล์ที่มักจัดการผิด เช่น `node_modules/`, `.env` และ lockfile

| เมื่อจบบทนี้ | สิ่งที่ควรอธิบายได้ |
|---|---|
| **เลือกไฟล์** | ไฟล์ไหนควร commit และไฟล์ไหนควร ignore |
| **Dependency** | ทำไมควรเก็บ `package.json` และ lockfile แต่ไม่เก็บ `node_modules/` |
| **Configuration** | `.env` ต่างจาก `.env.example` อย่างไร |
| **Team workflow** | เพิ่ม API ผ่าน feature branch, review และ PR อย่างไร |
| **แก้ข้อผิดพลาด** | หยุด track ไฟล์ที่เผลอ commit และรับมือเมื่อ secret หลุดอย่างไร |

## สารบัญ

- [ก่อนเริ่ม: Lab และโปรเจกต์ตัวอย่าง](#before-start)
- [Step 1–4: เตรียมโปรเจกต์และเลือกไฟล์เข้า Git](#project-setup)
- [Step 5–8: สร้าง Express App และ First Commit](#first-commit)
- [Step 9–14: เพิ่ม API ผ่าน Feature Branch และ PR](#feature-workflow)
- [Step 15–17: Dependency, ไฟล์ที่เผลอ Track และ Secret](#dependencies-and-tracking)
- [Step 18–20: ขอบเขต Branch, Commit และ Database](#change-scope)
- [Workflow สำหรับ Node Project](#daily-workflow)
- [Workshop Challenge](#challenge)
- [คำถามท้ายบทพร้อมเฉลย](#quiz)
- [สรุปและตารางคำสั่ง](#summary)

---

<a id="before-start"></a>

## ก่อนเริ่ม: Lab และโปรเจกต์ตัวอย่าง

เตรียม Git, Node.js, npm และ GitHub repository สำหรับฝึก โดย Express 5 ต้องใช้ Node.js 18 ขึ้นไป ให้เลือก Node.js รุ่นที่ยังอยู่ในช่วงสนับสนุน

ตรวจสอบเครื่องมือ:

```bash
git --version
node --version
npm --version
```

### เลือกชุดคำสั่งให้ตรงกับโปรเจกต์

Lab ในเอกสารใช้ **npm + JavaScript แบบ CommonJS** เพื่ออธิบายแนวคิด ส่วน [โปรเจกต์แนบ](employee-api/package.json) พัฒนาต่อด้วย **pnpm + TypeScript แบบ ES Modules** แล้ว

| รายการ | Lab ที่สร้างใหม่ในเอกสาร | โปรเจกต์แนบ `employee-api/` |
|---|---|---|
| Package manager | npm | pnpm ตาม `packageManager` ใน `package.json` |
| ไฟล์แอป | `src/app.js` ใช้ `require` | [src/app.ts](employee-api/src/app.ts) ใช้ `import` |
| Lockfile ที่ commit | `package-lock.json` | `pnpm-lock.yaml` |
| Config ที่ commit เพิ่ม | ตามที่โปรเจกต์ใช้ | `tsconfig.json`, `pnpm-workspace.yaml` |
| ติดตั้งจาก lockfile | `npm ci` | `pnpm install --frozen-lockfile` |
| รันแอป | `node src/app.js` | `pnpm exec tsx src/app.ts` |

> [!NOTE]
> หากฝึกกับโปรเจกต์แนบ ให้ใช้ pnpm และ stage ไฟล์ `.ts` ตามจริง โดยเก็บ lockfile ของ package manager ที่ทีมเลือกใช้ ส่วนโค้ด `require` และคำสั่ง npm ด้านล่างเป็น Lab สำหรับโปรเจกต์ใหม่แยกต่างหาก

---

<a id="project-setup"></a>

## Step 1: สร้าง Project ใหม่

Lab นี้จะสร้าง `employee-api` เป็น Git repository แยก ให้เริ่มจากโฟลเดอร์ฝึกนอก repository `git-workshop` เพื่อให้คำสั่ง Git ใน Lab ทำงานกับโปรเจกต์ API โดยตรง

```bash
mkdir employee-api
cd employee-api
npm init -y
```

ตอนนี้จะมี:

```text
employee-api/
└── package.json
```

ติดตั้ง Express:

```bash
npm install express
```

โครงสร้างจะเพิ่มเป็น:

```text
employee-api/
├── node_modules/
├── package.json
└── package-lock.json
```

---

## Step 2: ไฟล์ไหนควรเข้า Git?

| ไฟล์ / โฟลเดอร์ | Commit? | เหตุผล |
|---|:---:|---|
| `src/` | ✅ | Source code ของแอป |
| `package.json` | ✅ | ข้อมูลโปรเจกต์, scripts และ dependency ที่ต้องใช้ |
| `package-lock.json` | ✅ | ล็อก dependency tree สำหรับโปรเจกต์ที่ใช้ npm |
| `README.md` | ✅ | วิธีติดตั้ง รัน และใช้งานโปรเจกต์ |
| `.gitignore` | ✅ | กติกา ignore ที่ใช้ร่วมกัน |
| `.env.example` | ✅ | Template ของ config ที่ไม่มี secret จริง |
| `node_modules/` | ❌ | Dependency ที่ติดตั้งใหม่ได้ |
| `.env` และไฟล์ config ที่มี secret | ❌ | ค่าจริงเฉพาะ environment และข้อมูลลับ |
| `logs/`, `*.log` | ❌ | ข้อมูลระหว่างรันแอป |
| `dist/`, `coverage/` | ❌ | Build output และรายงานที่สร้างใหม่ได้ใน Lab นี้ |

### ทำไมไม่ Commit `node_modules/`?

Dependency อาจมีไฟล์จำนวนมาก แต่เราสร้างใหม่ได้จาก `package.json` และ lockfile จึงเก็บข้อมูลที่ใช้ติดตั้งแทนไฟล์ dependency ทั้งหมด

```mermaid
flowchart LR
    subgraph tracked["เก็บใน Git"]
        source["src/ และเอกสาร"]
        manifest["package.json"]
        lock["package-lock.json<br/>หรือ lockfile ที่ทีมใช้"]
        template[".env.example<br/>ไม่มี Secret จริง"]
    end
    clone["Clone โปรเจกต์"]
    install["ติดตั้ง Dependency<br/>npm ci / pnpm install --frozen-lockfile"]
    modules["node_modules/<br/>สร้างในเครื่อง ไม่ Commit"]
    manifest --> clone
    lock --> clone
    clone --> install --> modules
    classDef shared fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef generated fill:#fef3c7,stroke:#d97706,color:#78350f
    class source,manifest,lock,template shared
    class modules generated
```

เมื่อ clone โปรเจกต์ npm มาใหม่ ใช้ `npm install` เพื่อติดตั้งได้ หรือใช้ `npm ci` เมื่อมี lockfile ที่ตรงกับ `package.json` และต้องการติดตั้งตาม lockfile โดยไม่แก้ไฟล์นั้น

---

## Step 3: สร้าง `.gitignore`

สร้างไฟล์ `.gitignore` ที่ root ของ `employee-api`:

```gitignore
node_modules/

.env
.env.*
!.env.example

logs/
*.log

dist/
coverage/
```

| Pattern | ความหมาย |
|---|---|
| `.env` | Ignore ไฟล์ `.env` |
| `.env.*` | Ignore เช่น `.env.local`, `.env.development`, `.env.production` |
| `!.env.example` | ยกเว้น `.env.example` ให้สามารถนำเข้า Git ได้ |

> [!IMPORTANT]
> `.gitignore` ไม่หยุด track ไฟล์ที่ Git track อยู่แล้ว กรณีเผลอ commit ไฟล์ไปก่อน ต้องนำออกจาก index เพิ่มเติมตาม Step 16–17

---

## Step 4: สร้าง `.env` และ `.env.example`

### `.env`: ค่าที่ใช้ในเครื่อง

ตัวอย่างต่อไปนี้เป็น placeholder ให้แทนค่าจริงเฉพาะในเครื่อง และไม่ commit ไฟล์นี้:

```dotenv
PORT=3000
DATABASE_URL=replace-with-your-local-database-url
JWT_SECRET=replace-with-your-local-secret
```

### `.env.example`: Template ที่แชร์ได้

```dotenv
PORT=3000
DATABASE_URL=
JWT_SECRET=
```

| ไฟล์ | เก็บอะไร | เข้า Git หรือไม่? |
|---|---|---|
| `.env` | ค่าจริงของ environment รวมถึง secret | ไม่ commit |
| `.env.example` | ชื่อ config และค่าตัวอย่างที่เปิดเผยได้ | Commit |

คนที่ clone โปรเจกต์จะรู้ว่าต้องตั้งค่าอะไร โดยไม่เห็น secret ของเรา

> [!NOTE]
> Lab นี้ใช้ `.env` เพื่อฝึกจัดการไฟล์ด้วย Git ตัวอย่างแอปด้านล่างยังใช้พอร์ต `3000` โดยตรง และยังไม่ได้โหลด `.env`, เชื่อมฐานข้อมูล หรือใช้ JWT

---

<a id="first-commit"></a>

## Step 5: สร้าง Express App

สร้างโฟลเดอร์:

```bash
mkdir src
```

สร้าง `src/app.js`:

```javascript
const express = require("express");

const app = express();

app.use(express.json());

app.get("/api/employees", (req, res) => {
    res.json([
        { id: 1, name: "Somchai" },
        { id: 2, name: "Somsak" }
    ]);
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
```

รันแอปจาก root ของโปรเจกต์:

```bash
node src/app.js
```

เปิด `http://localhost:3000/api/employees` ควรได้รายการพนักงานสองคน เมื่อต้องการหยุด server ให้กด `Ctrl+C`

โค้ดนี้ใช้ CommonJS หาก `package.json` ของคุณมี `"type": "module"` ให้ใช้รูปแบบ `import` แบบโปรเจกต์แนบแทน

---

## Step 6: เช็กไฟล์ก่อน First Commit

ตอนนี้โครงสร้างของ Lab เป็นประมาณนี้:

```text
employee-api/
├── node_modules/       # Ignore
├── src/
│   └── app.js
├── .env                # Ignore
├── .env.example
├── .gitignore
├── package.json
└── package-lock.json
```

เริ่ม Git แล้วตรวจสอบ:

```bash
git init
git status
```

| ควรเห็นเป็น Untracked | ไม่ควรเห็นในรายการปกติ |
|---|---|
| `src/` | `node_modules/` |
| `.env.example` | `.env` |
| `.gitignore` | ไฟล์ log ที่ถูก ignore |
| `package.json` | |
| `package-lock.json` | |

หากยังเห็น `.env` หรือ `node_modules/` ในรายการปกติ ให้ตรวจชื่อและตำแหน่ง `.gitignore` รวมถึงการ track ไฟล์เดิมก่อน stage งาน

---

## Step 7: First Commit

ตรวจสถานะ Stage แล้วตรวจสิ่งที่จะ commit:

```bash
git status
git add .
git diff --staged
```

ดูให้แน่ใจว่าไม่มี `.env`, secret จริง หรือไฟล์ใน `node_modules/` จากนั้น:

```bash
git commit -m "chore: initialize Express API project"
```

`chore` ใช้สื่อถึงงานเริ่มต้นและการตั้งค่าโปรเจกต์ในตัวอย่างนี้

---

## Step 8: เชื่อม Repository บน GitHub

สร้าง GitHub repository ว่างชื่อ เช่น `employee-api` โดยไม่เพิ่ม README, License หรือ `.gitignore` จาก GitHub หาก local มี commit แล้ว

ตั้งชื่อ branch หลักให้เป็น `main` เชื่อม remote แล้ว push:

```bash
git branch -M main
git remote add origin <repository-url>
git push -u origin main
```

แทน `<repository-url>` ด้วย URL ของ repository สำหรับ Lab ตอนนี้ `main` คือ baseline ของโปรเจกต์

---

<a id="feature-workflow"></a>

## Step 9: สร้าง Feature Branch

Requirement ใหม่คือ **เพิ่ม API สำหรับดู Employee ตาม ID** ให้เริ่มจาก `main` ล่าสุด:

```bash
git switch main
git pull
git switch -c feature/employee-by-id
```

```text
main
  └── feature/employee-by-id
```

---

## Step 10: เพิ่ม API รายละเอียดพนักงาน

แก้ `src/app.js` โดยย้ายข้อมูลพนักงานออกมาเป็น array ที่ทั้งสอง endpoint ใช้ร่วมกัน:

```javascript
const express = require("express");

const app = express();

app.use(express.json());

const employees = [
    { id: 1, name: "Somchai" },
    { id: 2, name: "Somsak" }
];

app.get("/api/employees", (req, res) => {
    res.json(employees);
});

app.get("/api/employees/:id", (req, res) => {
    const id = Number(req.params.id);

    const employee = employees.find(
        employee => employee.id === id
    );

    if (!employee) {
        return res.status(404).json({
            message: "Employee not found"
        });
    }

    res.json(employee);
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
```

รันแอปและตรวจ endpoint เช่น `/api/employees/1` กับ `/api/employees/999` หาก server เดิมยังรันอยู่ ให้หยุดแล้วเริ่มใหม่เพื่อใช้โค้ดล่าสุด

---

## Step 11: เช็ก Diff ก่อน Commit

ตรวจสอบว่าแก้ไฟล์อะไร และเนื้อหาเปลี่ยนอย่างไร:

```bash
git status
git diff
```

จากนั้น stage เฉพาะไฟล์ที่เกี่ยวข้อง และตรวจอีกครั้ง:

```bash
git add src/app.js
git diff --staged
git commit -m "feat: add employee detail endpoint"
```

> [!TIP]
> ตรวจทั้ง diff ก่อน stage และ staged diff ก่อน commit เพื่อให้หนึ่ง commit มีขอบเขตตรงกับงานที่ตั้งใจส่ง

---

## Step 12: Push Feature Branch และเปิด PR

Push ครั้งแรกพร้อมตั้ง upstream:

```bash
git push -u origin feature/employee-by-id
```

หากมี commit เพิ่มใน branch เดิม ครั้งต่อไปใช้ `git push` ได้

จากนั้นเปิด PR บน GitHub:

| ช่อง | Branch |
|---|---|
| **base** | `main` |
| **compare** | `feature/employee-by-id` |

```mermaid
flowchart LR
    main["main ล่าสุด"] --> feature["feature/employee-by-id"]
    feature --> commit["เพิ่ม API และ Commit"]
    commit --> push["Push Feature"]
    push --> pr["เปิด PR เข้า main"]
    pr --> review["Review และทดสอบ"]
    review --> fix["แก้ไขใน Feature เดิม<br/>Commit และ Push เพิ่ม"]
    fix --> review
    review -->|ผ่านเงื่อนไขของทีม| merge["Merge บน GitHub"]
    merge --> local["Pull main กลับ Local"]
    classDef localWork fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef github fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class main,feature,commit,fix,local localWork
    class push,pr,review,merge github
```

---

## Step 13: แก้ตาม Code Review

สมมติ reviewer ขอว่า:

> ถ้า `id` ไม่ใช่จำนวนเต็ม ควรตอบ `400` แทน `404`

แก้ handler เดิมของ `GET /api/employees/:id` เป็นโค้ดนี้ โดยไม่เพิ่ม route ซ้ำ:

```javascript
app.get("/api/employees/:id", (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
        return res.status(400).json({
            message: "Invalid employee id"
        });
    }

    const employee = employees.find(
        employee => employee.id === id
    );

    if (!employee) {
        return res.status(404).json({
            message: "Employee not found"
        });
    }

    res.json(employee);
});
```

### กรณีที่ควรตรวจสอบ

| Request | ผลที่คาดหวังหลังแก้ |
|---|---|
| `GET /api/employees/1` | `200` พร้อมข้อมูลพนักงาน |
| `GET /api/employees/999` | `404` พร้อม `Employee not found` |
| `GET /api/employees/abc` | `400` พร้อม `Invalid employee id` |
| `GET /api/employees/1.5` | `400` พร้อม `Invalid employee id` |

เมื่อแก้และตรวจแล้ว:

```bash
git diff
git add src/app.js
git diff --staged
git commit -m "fix: validate employee id parameter"
git push
```

**PR เดิมจะอัปเดต** ตาม commit ที่ push เข้า feature branch ไม่ต้องสร้าง PR ใหม่

---

## Step 14: หลัง Merge PR

เมื่อ merge บน GitHub แล้ว กลับมาอัปเดต local:

```bash
git switch main
git pull
git branch -d feature/employee-by-id
```

ลบ remote feature branch บน GitHub เมื่อไม่ใช้แล้ว จากนั้น cleanup reference เก่า:

```bash
git fetch origin --prune
```

> [!NOTE]
> หลัง Squash หรือ Rebase merge บางกรณี `git branch -d` อาจตรวจว่า commit เดิมยังไม่ fully merged ให้ตรวจว่า PR merge แล้ว งานอยู่ใน `main` และไม่มีงานที่ต้องเก็บใน feature ก่อนตัดสินใจลบต่อ

---

<a id="dependencies-and-tracking"></a>

## Step 15: `package.json` กับ Lockfile

สมมติต้องเพิ่ม dependency `cors` ให้ทำใน feature branch สำหรับงานนั้น:

```bash
git switch -c chore/add-cors
npm install cors
```

Git จะเห็นการแก้ไขประมาณนี้:

```text
modified: package.json
modified: package-lock.json
```

สำหรับ application ที่ใช้ npm ควร commit ทั้งคู่:

```bash
git add package.json package-lock.json
git diff --staged
git commit -m "chore: add cors dependency"
```

การติดตั้ง dependency ยังไม่ได้เปิดใช้ CORS ในแอป หากต้องการใช้ ต้องเพิ่ม middleware และการตั้งค่าที่เกี่ยวข้องด้วย

### ทำไมต้อง Commit Lockfile?

`package.json` อาจกำหนดช่วงเวอร์ชัน เช่น:

```json
{
    "dependencies": {
        "express": "^5.0.0"
    }
}
```

นี่เป็นเพียงตัวอย่าง version range ไม่ใช่การระบุเวอร์ชันล่าสุด Lockfile จะบันทึก dependency tree ที่ resolve แล้ว เพื่อให้เครื่องของทีมและ CI ติดตั้งจากชุดข้อมูลเดียวกันได้

| คำสั่ง npm | ใช้เมื่อ |
|---|---|
| `npm install` | ติดตั้งหรือปรับ dependency โดยอาจอัปเดต lockfile |
| `npm install cors` | เพิ่ม package พร้อมอัปเดต manifest และ lockfile |
| `npm ci` | ติดตั้งตาม lockfile ที่มีอยู่และตรงกับ manifest โดยไม่แก้ manifest หรือ lockfile |

`npm ci` จะลบ `node_modules/` เดิมก่อนติดตั้ง และแจ้ง error หาก lockfile ไม่ตรงกับ `package.json`

สำหรับโปรเจกต์แนบที่ใช้ pnpm ให้ใช้ `pnpm add cors` และ commit `package.json` กับ `pnpm-lock.yaml` แทน หากเพิ่ม dependency นั้นไว้แล้ว ไม่ต้องเพิ่มซ้ำเพื่อฝึกขั้นตอนนี้

ส่ง branch นี้ผ่าน PR ตาม workflow ของทีม และกลับมาอัปเดต `main` หลัง merge ก่อนเริ่ม feature ถัดไป

---

## Step 16: ถ้าเผลอ Commit `node_modules/`

การเพิ่ม `node_modules/` ใน `.gitignore` อย่างเดียวไม่เพียงพอ หากไฟล์ถูก track ไปแล้ว

เพิ่ม pattern นี้ใน `.gitignore` ก่อน:

```gitignore
node_modules/
```

จากนั้นนำไฟล์ออกจาก index และ commit การเปลี่ยนแปลง:

```bash
git rm -r --cached node_modules
git add .gitignore
git diff --staged
git commit -m "chore: stop tracking node_modules"
```

ไฟล์ในเครื่องยังอยู่ แต่ commit ใหม่จะหยุด track ไฟล์เหล่านั้น ส่วนไฟล์ใน commit เก่าจะยังคงอยู่ใน history

---

## Step 17: ถ้าเผลอ Commit `.env`

ตรวจว่า `.gitignore` มี pattern สำหรับ `.env` แล้ว จากนั้นหยุด track:

```bash
git rm --cached .env
git add .gitignore
git diff --staged
git commit -m "chore: stop tracking environment file"
```

`--cached` นำไฟล์ออกจาก index โดยเก็บไฟล์ในเครื่องไว้

### หาก Secret ถูก Push แล้ว

ถ้า `.env` มี secret จริง เช่น `JWT_SECRET`, `DB_PASSWORD`, `API_KEY` หรือ `SMTP_PASSWORD` และถูก push ไปแล้ว ให้ถือว่า secret อาจถูกเปิดเผย:

1. เปลี่ยน password หรือ revoke / rotate key และ token ที่เกี่ยวข้อง
2. หยุด track และป้องกันการเพิ่มไฟล์ซ้ำด้วย `.gitignore`
3. หากต้องล้างข้อมูลจาก history ให้ดำเนินการร่วมกับผู้ดูแล repository ตามขั้นตอนของทีม

> [!WARNING]
> การลบ `.env` ใน commit ล่าสุดไม่ได้ลบ secret จาก commit เก่า และไม่ทำให้ key ที่ถูกเปิดเผยกลับมาปลอดภัย ต้องเปลี่ยนหรือเพิกถอน secret นั้นด้วย

---

<a id="change-scope"></a>

## Step 18: ตั้งชื่อ Branch ให้ผูกกับงาน

| ประเภทงาน | ตัวอย่าง Branch |
|---|---|
| เพิ่ม Feature | `feature/employee-create`, `feature/employee-search` |
| เพิ่ม Upload หรือ Login | `feature/upload-image`, `feature/auth-login` |
| แก้ Bug | `bugfix/employee-validation`, `bugfix/upload-file-size` |
| แก้ปัญหาเร่งด่วน | `hotfix/login-error` |
| ปรับโครงสร้าง | `refactor/employee-service` |

ชื่ออย่าง `feature/backend`, `feature/api` หรือ `feature/update` กว้างเกินไปสำหรับงานที่ต้อง review แยกเป็นส่วน ๆ

### ตัวอย่าง: Upload System

แทนที่จะทำทั้งระบบใน branch เดียวเป็นเวลานาน ให้แบ่งเป็นงานที่ส่งและตรวจได้ เช่น:

```text
feature/upload-image-api
feature/file-history-api
feature/remove-file
feature/upload-config
feature/admin-auth
```

แต่ละ branch ใช้ flow เดิม:

```text
ทำงาน → Commit → Push → PR → Review → Merge
```

ขอบเขตที่ชัดช่วยให้ reviewer ตรวจงานและเลือกย้อนการเปลี่ยนแปลงได้ง่ายขึ้น

---

## Step 19: แบ่ง Commit ตามการเปลี่ยนแปลงที่เกี่ยวข้องกัน

หากแก้หลายเรื่อง เช่น เพิ่ม Upload API, เปลี่ยน JWT, แก้ CSS, เพิ่ม migration และแก้ README ให้ตรวจแล้วแบ่งตามขอบเขตงาน

ตัวอย่าง commit ที่สื่อความหมาย:

```text
feat: add image upload endpoint
fix: validate upload file size
docs: document upload API
```

> **หลักที่ควรจำ:** หนึ่ง commit ควรอธิบายการเปลี่ยนแปลงหนึ่งเรื่องได้ โดยไม่จำเป็นต้องแยกทุกไฟล์หรือทุกบรรทัดเป็น commit

ก่อน commit ใช้ `git add <file>` หรือเลือก stage เฉพาะส่วนที่เกี่ยวข้อง แล้วตรวจ `git diff --staged` เสมอ

---

## Step 20: Git กับ Database

Git เก็บโค้ดและข้อมูลที่ใช้สร้างโครงสร้างฐานข้อมูลได้ เช่น:

| ควรเก็บใน Git เมื่อไม่มี Secret | ไม่ควรนำมา Commit ใน Lab นี้ |
|---|---|
| SQL scripts | Database ที่กำลังใช้งานจริง |
| Prisma schema | ไฟล์ข้อมูลหรือ backup ที่มีข้อมูลจริง / ข้อมูลลับ |
| Migration files | Credential สำหรับเชื่อมต่อฐานข้อมูล |
| Seed scripts ที่เป็นข้อมูลตัวอย่าง | ข้อมูลส่วนบุคคลจากระบบจริง |

```mermaid
flowchart LR
    git["Git Repository<br/>Schema / Migration / Seed Scripts"]
    developer["Developer รับโค้ดด้วย Pull"]
    migration["รัน Migration<br/>ตามขั้นตอนของโปรเจกต์"]
    database["Database ใน Environment นั้น"]
    git --> developer --> migration --> database
    classDef code fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef runtime fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class git,developer,migration code
    class database runtime
```

**Pull โค้ดมาแล้วไม่ได้ทำให้ฐานข้อมูลเปลี่ยนตามทันที** ต้องใช้เครื่องมือและขั้นตอน migration ของโปรเจกต์ ซึ่งจะเรียนต่อใน Workshop 14

---

<a id="daily-workflow"></a>

## Workflow สำหรับ Node Project

### 1. เริ่มจาก Main ล่าสุด

```bash
git switch main
git pull
git switch -c feature/employee-create
```

### 2. พัฒนาและตรวจการเปลี่ยนแปลง

```bash
git status
git diff
```

### 3. Stage เฉพาะงาน แล้ว Commit

สำหรับโปรเจกต์ที่แยก route และ service แล้ว ตัวอย่างคำสั่งเป็นดังนี้ ให้ปรับ path ให้ตรงกับไฟล์จริง หากยังใช้ Lab ไฟล์เดียว ให้ stage `src/app.js`:

```bash
git add src/routes/employee.js
git add src/services/employeeService.js
git diff --staged
git commit -m "feat: add employee create endpoint"
```

### 4. Push และเปิด PR

```bash
git push -u origin feature/employee-create
```

เปิด PR เข้า `main` ตรวจ diff ทดสอบ และแก้ตาม review โดย push เพิ่มเข้า branch เดิม

### 5. หลัง Merge

```bash
git switch main
git pull
git branch -d feature/employee-create
git fetch origin --prune
```

ลบ remote feature branch บน GitHub เมื่อไม่ต้องใช้ และตรวจผล `-d` ตามข้อควรทราบใน Step 14

---

<a id="challenge"></a>

## Workshop Challenge: เพิ่ม Employee

เพิ่ม endpoint **`POST /api/employees`** และส่งงานผ่าน PR หนึ่งรอบ

### 1. สร้าง Feature Branch

```bash
git switch main
git pull
git switch -c feature/create-employee
```

### 2. เพิ่ม Endpoint

เพิ่ม route ต่อไปนี้ใน `src/app.js` ก่อน `app.listen(...)` โดยใช้ array `employees` และ `express.json()` จาก Lab เดิม:

```javascript
app.post("/api/employees", (req, res) => {
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({
            message: "Name is required"
        });
    }

    const employee = {
        id: employees.length + 1,
        name
    };

    employees.push(employee);

    return res.status(201).json(employee);
});
```

ตัวอย่างนี้ฝึก workflow โดยใช้ข้อมูลใน memory เมื่อ restart server ข้อมูลที่เพิ่มจะหาย การตรวจ `name` เป็นเพียงเงื่อนไขเบื้องต้น และวิธีสร้าง ID นี้ใช้กับ array ใน Lab ที่ยังไม่มีการลบข้อมูล

### 3. ตรวจผลการทำงาน

ส่ง request ด้วยเครื่องมือ HTTP ที่ถนัด โดยใช้ `Content-Type: application/json`:

```http
POST /api/employees HTTP/1.1
Host: localhost:3000
Content-Type: application/json

{
    "name": "Anan"
}
```

| กรณีทดสอบ | ผลที่คาดหวัง |
|---|---|
| Body `{ "name": "Anan" }` | `201` พร้อมข้อมูลพนักงานใหม่ |
| Body `{}` หรือ `{ "name": "" }` | `400` พร้อม `Name is required` |
| เรียก `GET /api/employees` หลังเพิ่ม | เห็นพนักงานใหม่ในรายการก่อน restart server |

### 4. ส่งงานด้วยตัวเอง

- [ ] ตรวจ `git status` และ `git diff`
- [ ] Stage เฉพาะไฟล์ที่เกี่ยวข้อง
- [ ] ตรวจ `git diff --staged`
- [ ] Commit ด้วยข้อความ เช่น `feat: add employee create endpoint`
- [ ] Push feature branch พร้อมตั้ง upstream ในครั้งแรก
- [ ] เปิด PR โดยเลือก `base: main` และ `compare: feature/create-employee`
- [ ] ระบุสิ่งที่เปลี่ยนและผลทดสอบจริงใน PR
- [ ] หลัง merge ให้ pull `main` และ cleanup branch ที่ไม่ใช้แล้ว

---

<a id="quiz"></a>

## คำถามท้าย Workshop

ลองตอบเองก่อนเปิดเฉลย:

1. ทำไมเราไม่ commit `node_modules/`?
2. ทำไมควร commit `package-lock.json` สำหรับแอปที่ใช้ npm?
3. `.env` กับ `.env.example` ต่างกันอย่างไรในมุม Git?
4. หลัง `git push -u origin feature/create-employee` ครั้งแรก ครั้งถัดไปต้องใช้ `-u` อีกไหม?
5. ถ้าเพิ่ม `.env` เข้า `.gitignore` แต่ Git ยังเห็น `.env` เป็น modified แปลว่าอะไร?

<details>
<summary><strong>ดูเฉลย</strong></summary>

1. เพราะติดตั้งใหม่ได้จาก manifest และ lockfile และมีไฟล์จำนวนมากที่ไม่จำเป็นต้องเก็บใน repository
2. เพราะ lockfile บันทึก dependency tree ที่ resolve แล้ว ช่วยให้ติดตั้งสอดคล้องกันระหว่างเครื่องและ CI
3. `.env` มีค่าจริงและอาจมี secret จึงไม่ commit ส่วน `.env.example` เป็น template ที่ไม่มี secret จริง จึงแชร์ใน Git ได้
4. ไม่ต้อง ใช้ `git push` ได้เมื่อยังอยู่ใน branch เดิมและตั้ง upstream ไว้แล้ว
5. `.env` ถูก track มาก่อนแล้ว `.gitignore` ไม่หยุด track ให้เอง ต้องนำออกจาก index เช่น `git rm --cached .env` และ commit การเปลี่ยนแปลง

</details>

---

<a id="summary"></a>

## สรุป Workshop 13

### เลือกไฟล์ให้ถูก

| Commit | Ignore |
|---|---|
| `src/`, `README.md` | `node_modules/` |
| `package.json` และ lockfile ของทีม | `.env` และ config ที่มี secret |
| `.gitignore`, `.env.example` | `logs/`, `*.log` |
| Config, schema และ migration ที่ใช้ร่วมกัน | `dist/`, `coverage/` สำหรับ Lab นี้ |

### ตารางคำสั่งที่ควรจำ

| คำสั่ง | จุดประสงค์ |
|---|---|
| `npm install <package>` | เพิ่ม dependency ในโปรเจกต์ npm |
| `npm ci` | ติดตั้งจาก npm lockfile ที่ตรงกับ manifest |
| `git status` / `git diff` | ตรวจรายการและเนื้อหาที่เปลี่ยน |
| `git diff --staged` | ตรวจสิ่งที่กำลังจะ commit |
| `git push -u origin <branch>` | Push ครั้งแรกพร้อมตั้ง upstream |
| `git rm --cached <file>` | หยุด track ไฟล์ โดยเก็บไฟล์ในเครื่องไว้ |
| `git rm -r --cached node_modules` | หยุด track dependency ที่เผลอเพิ่มเข้า Git |
| `git fetch origin --prune` | Cleanup remote-tracking references ของ branch ที่ถูกลบแล้ว |

### ภาพจำ Workflow

```text
Main ล่าสุด → Feature Branch → พัฒนาและทดสอบ
    → ตรวจ Diff → Stage → ตรวจ Staged Diff → Commit
    → Push → Pull Request → Review → Merge
    → Pull Main กลับ Local → Cleanup Branch
```

> **จำไว้:** เก็บ source code, config template และข้อมูลที่ใช้ติดตั้งหรือสร้างระบบ ส่วน dependency ที่ติดตั้งแล้ว ไฟล์ runtime และ secret จริงให้จัดการตามหน้าที่ของแต่ละอย่าง

**Workshop 14 ถัดไป:** Git + Prisma / Database Migration — การเก็บ `schema.prisma`, `prisma/migrations/`, การจัดการ `.env` และการอัปเดตฐานข้อมูลของแต่ละ developer หลังรับโค้ดใหม่

---

## เอกสารอ้างอิง

- [Express: การเตรียมโปรเจกต์และติดตั้ง Express](https://expressjs.com/en/starter/installing/)
- [npm: หน้าที่ของ package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/)
- [npm: การติดตั้งด้วย npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/)
- [pnpm: การติดตั้งและ frozen lockfile](https://pnpm.io/cli/install)
- [Git: กฎของ .gitignore และไฟล์ที่ถูก Track แล้ว](https://git-scm.com/docs/gitignore)
