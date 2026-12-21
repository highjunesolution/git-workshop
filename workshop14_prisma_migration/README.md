# Workshop 14: Git + Prisma Migration

> จัดการประวัติ Database Schema ด้วย Git ผ่าน Prisma ORM 7, SQL Server, TypeScript และ pnpm

จาก Workshop 13 เราใช้ Git กับ Node.js / Express ได้แล้ว บทนี้จะต่อยอดไปสู่การเปลี่ยนโครงสร้างฐานข้อมูลผ่าน **Migration** และส่งต่อการเปลี่ยนแปลงให้ developer คนอื่นและแต่ละ environment ใช้งานได้

| เมื่อจบบทนี้ | สิ่งที่ควรเข้าใจ |
|---|---|
| **Schema และ Migration** | ทำไมต้อง commit ทั้งสองอย่างไปด้วยกัน |
| **Git กับ Database** | ทำไม pull โค้ดแล้วฐานข้อมูลยังไม่เปลี่ยน |
| **Prisma Client** | เมื่อไรต้อง generate types ใหม่ |
| **Development / Production** | เลือก `migrate dev` และ `migrate deploy` ให้ถูก environment |
| **Team workflow** | ตรวจ SQL, review PR และจัดการการเปลี่ยน schema พร้อมกัน |

## สารบัญ

- [ก่อนเริ่มและภาพรวม](#overview)
- [1–3: โครงสร้างโปรเจกต์และไฟล์ที่เข้า Git](#project-files)
- [4–10: เพิ่ม Field สร้าง Migration และเปิด PR](#create-migration)
- [11–15: รับงานจากทีมและเตรียมเครื่องใหม่](#team-sync)
- [16–18: Development, Production และ db push](#environments)
- [19–22: ประวัติ Migration และ Conflict](#migration-history)
- [23: TypeScript + Prisma ใน Service](#typescript-service)
- [Workshop Challenge](#challenge)
- [คำถามท้ายบทพร้อมเฉลย](#quiz)
- [สรุป Workflow และตารางคำสั่ง](#summary)

---

<a id="overview"></a>

## ก่อนเริ่มและภาพรวม

บทนี้อิง **Prisma ORM 7 + SQL Server** ตาม [package.json ของโปรเจกต์แนบ](employee-api/package.json) ซึ่งกำหนด version range ของ `prisma`, `@prisma/client` และ `@prisma/adapter-mssql` เป็น `^7.10.1` พร้อมใช้ pnpm ตามค่า `packageManager`

รันคำสั่ง Prisma จาก root ของ `employee-api` ตัวอย่างจะระบุ `--config prisma7.config.ts` ให้ตรงกับ [ไฟล์ config ที่ใช้จริง](employee-api/prisma7.config.ts) หากโปรเจกต์อื่นใช้ `prisma.config.ts` ให้ปรับ path ให้ตรงกัน

เตรียม development database ของตัวเองและตั้งค่า `.env` ให้เชื่อมต่อได้ การใช้ `migrate dev` ต้องมี shadow database หรือสิทธิ์ที่เหมาะสมสำหรับ workflow นี้ด้วย

> [!NOTE]
> โปรเจกต์แนบมี migration สำหรับ `email` และ `department` แล้ว ตัวอย่างด้านล่างอธิบายลำดับการพัฒนาจาก schema เริ่มต้น หาก field มีอยู่แล้ว ให้ศึกษาประวัติเดิมหรือเลือก field ใหม่สำหรับฝึก แทนการสร้าง migration ซ้ำ

### ภาพรวม: แต่ละเครื่องมือทำหน้าที่อะไร?

```mermaid
flowchart TD
    schema["แก้ schema.prisma"] --> migration["สร้าง Migration และตรวจ SQL"]
    migration --> dev["Apply เข้า Development Database"]
    migration --> commit["Commit Schema และ Migration"]
    schema --> generate["prisma generate<br/>อัปเดต Client และ Types"]
    commit --> pr["Push / PR / Review / Merge"]
    pr --> pull["Developer คนอื่น Pull"]
    pull --> apply["Apply Pending Migrations"]
    apply --> database["Database ของแต่ละคน<br/>มีโครงสร้างตาม Migration ชุดเดียวกัน"]
    pull --> client["Generate Client ของตัวเอง"]
    classDef source fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef databaseState fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef generated fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class schema,migration,commit,pr,pull source
    class dev,apply,database databaseState
    class generate,client generated
```

> **ภาพจำสำคัญ:** Git ส่งต่อไฟล์ ส่วน Prisma Migrate ใช้ไฟล์เหล่านั้นเปลี่ยนโครงสร้างฐานข้อมูล และ `prisma generate` สร้าง Client / Types สำหรับโค้ด

แผนภาพใช้ Mermaid ดูเป็นภาพได้บน GitHub หรือ Markdown Preview ที่รองรับ Mermaid

---

<a id="project-files"></a>

## 1. โครงสร้าง Project ที่ใช้

ตัวอย่าง Express + TypeScript project:

```text
employee-api/
├── src/
│   ├── controllers/
│   ├── services/
│   ├── routes/
│   ├── utils/
│   ├── generated/prisma/       # Generated output
│   └── app.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│       ├── migration_lock.toml
│       └── <timestamp>_<name>/
│           └── migration.sql
├── .env                       # ค่าจริงในเครื่อง ไม่ Commit
├── .env.example               # Template ที่ทีมควรเตรียมไว้
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── prisma7.config.ts
├── tsconfig.json
└── README.md
```

สำหรับ pnpm ให้ commit `package.json` และ `pnpm-lock.yaml` ส่วน `node_modules/` ติดตั้งใหม่ได้ จึงไม่เก็บใน Git แนวคิดเดียวกับ npm lockfile ใน Workshop 13

---

## 2. ไฟล์ Prisma ไหนต้องเข้า Git?

| ไฟล์ / โฟลเดอร์ | Commit? | หน้าที่ |
|---|:---:|---|
| `prisma/schema.prisma` | ✅ | อธิบาย models และโครงสร้างที่ต้องการ |
| `prisma/migrations/` | ✅ | SQL และประวัติการเปลี่ยน schema รวมถึง `migration_lock.toml` |
| `prisma7.config.ts` | ✅ | ระบุ schema, migrations path และแหล่งอ่าน connection URL |
| `package.json`, `pnpm-lock.yaml` | ✅ | กำหนด dependency และชุดเวอร์ชันที่ใช้ร่วมกัน |
| `.env.example` | ✅ | ชื่อ config และ placeholder ที่ไม่มี secret จริง |
| `.env` | ❌ | Connection string และ credential จริง |
| `node_modules/` | ❌ | Dependency ที่ติดตั้งในเครื่อง |
| `src/generated/prisma/` | ตามนโยบายทีม | Generated Client ซึ่งโปรเจกต์แนบเลือก ignore |

**Schema** บอกว่าฐานข้อมูลควรมีหน้าตาอย่างไร ส่วน **Migration** บอกว่าจะเปลี่ยนจากโครงสร้างก่อนหน้าไปสู่โครงสร้างใหม่ด้วย SQL อะไร

---

## 3. ตัวอย่าง Schema และ Configuration

สมมติเริ่มจาก model `Employee` ที่ยังไม่มี `email`:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "sqlserver"
}

model Employee {
  id       Int    @id @default(autoincrement())
  empCode  String @unique
  name     String
}
```

โปรเจกต์แนบอ่าน URL ผ่าน `prisma7.config.ts`:

```typescript
import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
  },
});
```

ตั้งค่าจริงใน `.env` ตัวอย่างนี้ใช้ placeholder:

```dotenv
DATABASE_URL="sqlserver://localhost:1433;database=EmployeeDB;user=YOUR_USER;password=YOUR_PASSWORD"
```

ส่วน `.env.example` ให้เก็บเฉพาะชื่อ config หรือค่าตัวอย่างที่เปิดเผยได้ เช่น:

```dotenv
DATABASE_URL=
```

> [!IMPORTANT]
> Commit ไฟล์ config ได้เมื่ออ่าน secret จาก environment และไม่มี credential จริงฝังอยู่ในไฟล์ ส่วน `.env` ไม่ควรเข้า Git

---

<a id="create-migration"></a>

## 4. เริ่ม Feature ใหม่

Requirement คือ **เพิ่ม Email ให้ Employee** เริ่มจาก branch หลักล่าสุด:

```bash
git switch main
git pull
git switch -c feature/employee-email
```

```text
main
  └── feature/employee-email
```

---

## 5. แก้ `schema.prisma`

เพิ่ม field แบบ optional:

```prisma
model Employee {
  id       Int     @id @default(autoincrement())
  empCode  String  @unique
  name     String
  email    String?
}
```

`String?` หมายถึง field ที่เป็น `null` ได้ ช่วยให้เพิ่ม column โดยไม่ต้องมี email ให้ทุกแถวเดิมทันที

**การแก้ไฟล์ schema อย่างเดียวยังไม่เปลี่ยนฐานข้อมูล** ต้องสร้างและ apply migration ต่อไป

---

## 6. สร้าง Migration

โดยทั่วไปคำสั่งนี้จะสร้าง migration จาก schema ที่เปลี่ยน และ apply เข้า development database:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts --name add_employee_email
```

หากต้องการตรวจ SQL ของ migration ใหม่ก่อน apply ให้ใช้ `--create-only` แทนคำสั่งด้านบน ใน Lab นี้จะใช้วิธีนี้ก่อน แล้ว apply หลังตรวจในหัวข้อ 8:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts --name add_employee_email --create-only
```

> [!NOTE]
> `--create-only` ยังตรวจ migration history และใช้ shadow database หาก Prisma แจ้ง drift หรือขอ reset ฐานข้อมูล ให้ตรวจสาเหตุและข้อมูลที่ต้องเก็บก่อนตอบรับ

โครงสร้างที่เกิดขึ้น เช่น:

```text
prisma/
├── schema.prisma
└── migrations/
    ├── migration_lock.toml
    └── 20261221022608_add_employee_email/
        └── migration.sql
```

ชื่อ timestamp จะแตกต่างกันตามเวลาที่สร้าง ส่วน [migration ตัวอย่างจริง](employee-api/prisma/migrations/20261221022608_add_employee_email/migration.sql) มี SQL สำหรับเพิ่ม column นี้

---

## 7. Git จะเห็นอะไรเปลี่ยน?

ตรวจสอบ:

```bash
git status
```

อาจเห็น:

```text
modified:
  prisma/schema.prisma

untracked:
  prisma/migrations/<timestamp>_add_employee_email/
```

สิ่งที่ควรอยู่ใน logical change เดียวกันคือ:

```text
Schema change + Migration SQL
```

หากส่งเฉพาะ schema คนอื่นจะเห็นโครงสร้างที่ต้องการ แต่ไม่มี migration ใหม่สำหรับอัปเกรดฐานข้อมูลตามขั้นตอนนั้น

---

## 8. ตรวจ Migration ก่อน Commit และ Apply

เปิด `migration.sql` อ่านว่า Prisma กำลังจะเปลี่ยนอะไร ตัวอย่างเฉพาะส่วนที่เพิ่ม column:

```sql
ALTER TABLE [dbo].[Employee]
ADD [email] NVARCHAR(1000);
```

ไฟล์ที่ generate จริงอาจมี transaction และ error handling เพิ่มเติม ให้ตรวจทั้งไฟล์

| สิ่งที่เห็นใน SQL | จุดที่ควรตรวจ |
|---|---|
| `ADD` column แบบ nullable | ชนิดข้อมูลและชื่อ column ตรง requirement หรือไม่ |
| `DROP TABLE`, `DROP COLUMN` | ตั้งใจลบข้อมูลหรือไม่ มีข้อมูลที่ต้องรักษาหรือไม่ |
| `ALTER COLUMN` | ข้อมูลเดิมเข้ากับชนิดหรือเงื่อนไขใหม่ได้หรือไม่ |
| `ADD UNIQUE`, `ADD FOREIGN KEY` | ข้อมูลเดิมผ่าน constraint ใหม่หรือไม่ |

เมื่อ review แล้วจึง apply migration ที่สร้างไว้ด้วย `--create-only`:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
```

ถ้าใช้คำสั่งแบบสร้างและ apply ไปแล้วในหัวข้อ 6 ให้ตรวจ SQL ก่อน commit เช่นกัน แต่การ review ครั้งนั้นเป็นการตรวจหลัง apply ใน development database แล้ว

---

## 9. Commit Schema และ Migration

ตรวจ diff แล้ว stage ทั้งสองส่วน:

```bash
git status
git diff
git add prisma/schema.prisma prisma/migrations/
git diff --staged
git commit -m "feat: add employee email field"
```

Migration ใหม่ที่เป็น untracked จะเห็นเนื้อหาผ่าน `git diff --staged` หลัง stage แล้ว

Schema และ migration ของการเพิ่ม email เป็นการเปลี่ยนแปลงเรื่องเดียวกัน จึงควรอยู่ใน commit ที่อธิบายงานนี้ได้ครบ

---

## 10. Push และ Pull Request

```bash
git push -u origin feature/employee-email
```

เปิด PR บน GitHub:

| ช่อง | Branch |
|---|---|
| **base** | `main` |
| **compare** | `feature/employee-email` |

Reviewer ควรตรวจทั้ง `schema.prisma`, `migration.sql` และ application code ที่เปลี่ยนตาม schema พร้อมดูผลทดสอบกับ development database

---

<a id="team-sync"></a>

## 11. Developer B Pull แล้วเกิดอะไรขึ้น?

เมื่อ PR ของ A merge แล้ว B รับงานด้วย:

```bash
git switch main
git pull
```

ตอนนี้ B มี schema และ migration ใหม่ แต่ฐานข้อมูลของ B อาจยังไม่มี `email`

| การทำงาน | Source / Migration Files | Database | Generated Client |
|---|---|---|---|
| `git pull` | อัปเดตไฟล์ใน branch | ยังไม่ apply migration | ไม่ generate ให้เองด้วย Git |
| `prisma migrate dev` | อาจสร้าง migration หาก schema มีการเปลี่ยนเพิ่ม | ตรวจ history และ apply ใน development | Prisma 7 ต้อง generate แยก |
| `prisma generate` | อ่าน schema และ generator | ไม่ apply migration | สร้าง Client / Types |

ใน development environment ของ B ให้ apply migration แล้ว generate:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
pnpm exec prisma generate --config prisma7.config.ts
```

หาก B ไม่ได้แก้ schema เพิ่ม และ history สอดคล้องกัน ควรเป็นการ apply migration ที่รับมาโดยไม่ต้องสร้าง migration ใหม่

### ภาพการส่งงานระหว่าง A และ B

```mermaid
sequenceDiagram
    participant A as Developer A
    participant G as Git Repository / PR
    participant B as Developer B
    participant DB as Development Database ของ B
    A->>A: แก้ Schema สร้างและตรวจ Migration
    A->>G: Commit และ Push Schema พร้อม Migration
    Note over G: Review และ Merge เข้า main
    B->>G: git pull
    G-->>B: รับไฟล์ Schema และ Migration
    Note over B,DB: Database ยังไม่เปลี่ยนจากการ Pull
    B->>DB: prisma migrate dev
    DB-->>B: Apply Pending Migrations สำเร็จ
    B->>B: prisma generate
    Note over B: Client และ Types ตรงกับ Schema ที่รับมา
```

---

## 12. Prisma Client ต้อง Generate เมื่อไร?

เมื่อเปลี่ยน schema ให้สร้าง Prisma Client ใหม่:

```bash
pnpm exec prisma generate --config prisma7.config.ts
```

ตัวอย่าง fields ที่ TypeScript จะรู้จักหลัง generate จาก schema ใหม่:

```typescript
employee.id;
employee.empCode;
employee.name;
employee.email;
```

> [!IMPORTANT]
> Prisma ORM 7 ไม่รัน `prisma generate` อัตโนมัติจาก `migrate dev` ให้มีขั้นตอน generate ชัดเจนหลัง schema เปลี่ยนหรือหลังรับ schema ใหม่จากทีม

การ generate ไม่ได้เปลี่ยนโครงสร้าง Database ดังนั้นต้องจัดการทั้ง migration และ Client ให้ครบ

---

## 13. Generated Prisma Client ต้อง Commit ไหม?

โปรเจกต์แนบ generate ไปที่ `src/generated/prisma/` และเลือก ignore path นี้ เพราะสร้างใหม่ได้จาก schema, generator และ dependency ที่กำหนดไว้

หากตั้งค่าโปรเจกต์ใหม่ สามารถเพิ่มใน `.gitignore`:

```gitignore
node_modules/
.env
.env.*
!.env.example
/src/generated/prisma/
```

| ประเภท | ตัวอย่าง | วิธีจัดการ |
|---|---|---|
| Source / History | Schema, migrations, Prisma config | Commit |
| Dependency definition | `package.json`, `pnpm-lock.yaml` | Commit |
| Generated output | `src/generated/prisma/` | ทำตามนโยบายทีม และ generate ก่อนใช้ |

หากทีมเลือกไม่เก็บ generated client ต้องมีขั้นตอน generate ในการ setup เครื่องและ build pipeline ด้วย

---

## 14. `pnpm-lock.yaml` เกี่ยวอะไรกับ Prisma?

เมื่อเพิ่มหรืออัปเดต dependency จะมีการเปลี่ยน `package.json` และ `pnpm-lock.yaml` ควรตรวจและ commit ทั้งคู่

สำหรับโปรเจกต์ใหม่ที่ต้องใช้ Prisma 7 กับ SQL Server ตัวอย่างการกำหนด major version คือ:

```bash
pnpm add @prisma/client@7 @prisma/adapter-mssql@7 dotenv
pnpm add -D prisma@7
```

ให้ CLI, Client และ adapter ใช้เวอร์ชันที่เข้ากันตามโปรเจกต์ โปรเจกต์แนบมี dependency เหล่านี้แล้ว จึงไม่ต้องติดตั้งเพิ่มซ้ำเพื่ออ่าน Lab

เมื่อแก้ dependency จริง:

```bash
git add package.json pnpm-lock.yaml
git diff --staged
git commit -m "chore: add Prisma dependencies"
```

Developer คนอื่นรับ lockfile แล้วติดตั้งตามโปรเจกต์ได้ สำหรับการติดตั้งจาก lockfile โดยไม่อัปเดตไฟล์ ใช้:

```bash
pnpm install --frozen-lockfile
```

หาก manifest ไม่ตรงกับ lockfile ให้ตรวจและแก้ความสอดคล้องของไฟล์ตาม workflow ของทีม

---

## 15. ลำดับตอน Developer ใหม่ Clone Project

สมมติ `employee-api` เป็น repository ของแอปโดยตรง:

```bash
git clone <repository-url>
cd employee-api
pnpm install --frozen-lockfile
```

หาก clone `git-workshop` นี้ ให้เข้า `workshop14_prisma_migration/employee-api` แทน

สร้าง `.env` สำหรับเครื่องตัวเองจาก `.env.example` ของทีม หรือตั้งชื่อตัวแปรตามหัวข้อ 3 แล้วเตรียม database ที่เชื่อมต่อได้ จากนั้น:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
pnpm exec prisma generate --config prisma7.config.ts
pnpm dev
```

```text
Clone → Install Dependencies → ตั้งค่า .env และ Development Database
      → Apply Migrations → Generate Client → Run Application
```

`pnpm dev` ใช้ script `dev` ที่โปรเจกต์แนบกำหนดไว้ หากเป็นโปรเจกต์อื่นให้ใช้คำสั่งรันของโปรเจกต์นั้น

---

<a id="environments"></a>

## 16. Development และ Production ใช้คนละคำสั่ง

| คำสั่ง | ใช้ทำอะไร | Environment |
|---|---|---|
| `prisma migrate dev` | ตรวจ history สร้าง migration จาก schema ที่เปลี่ยน และ apply โดยใช้ shadow database | Development |
| `prisma migrate deploy` | Apply pending migrations ที่เตรียมไว้แล้ว | Staging / Production / Pipeline |
| `prisma generate` | สร้าง Client / Types จาก schema | Development และ Build |

### Development

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
```

### Staging / Production

```bash
pnpm exec prisma migrate deploy --config prisma7.config.ts
```

> [!WARNING]
> `migrate dev` เป็นคำสั่งสำหรับ development และอาจขอ reset เมื่อพบปัญหา history หรือ drift ให้ใช้ `migrate deploy` สำหรับ apply migration ใน staging / production ตาม pipeline ของทีม

`migrate deploy` ไม่สร้าง migration ใหม่ ไม่ generate Client และไม่ได้ตรวจ schema drift แบบ `migrate dev`

---

## 17. Production Flow

ตัวอย่าง pipeline หลัง PR merge โดยแต่ละขั้นต้องสำเร็จก่อนดำเนินการต่อ:

```mermaid
flowchart TD
    merge["PR Merge เข้า main"] --> install["CI/CD<br/>pnpm install --frozen-lockfile"]
    install --> config["เตรียม Environment Config และ Secrets"]
    config --> generate["prisma generate"]
    generate --> build["Build TypeScript และตรวจงาน"]
    build --> migration["prisma migrate deploy<br/>Apply Pending Migrations"]
    migration --> deploy["Deploy Application"]
    classDef buildStep fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef deployStep fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    class merge,install,config,generate,build buildStep
    class migration,deploy deployStep
```

แกนคำสั่งสำหรับโปรเจกต์แนบ หลังเตรียม environment แล้ว:

```bash
pnpm exec prisma generate --config prisma7.config.ts
pnpm build
pnpm exec prisma migrate deploy --config prisma7.config.ts
```

Pipeline ต้องมี Prisma CLI และ config ที่จำเป็นในขั้น migration โดยมักจัดให้เป็นงาน deploy ที่ควบคุมลำดับ แทนการให้ทุก app instance รัน migration พร้อมกัน

Migration จึงถูก version control ร่วมกับ application และต้องออกแบบการเปลี่ยน schema ให้เข้ากับแผน rollout ของแอปด้วย

---

## 18. `db push` ต่างจาก Migration อย่างไร?

คำสั่งนี้ปรับฐานข้อมูลให้ตรงกับ schema โดยไม่สร้าง migration history:

```bash
pnpm exec prisma db push --config prisma7.config.ts
```

| วิธี | สร้าง Migration Files? | เหมาะกับ |
|---|:---:|---|
| `migrate dev` | ✅ เมื่อ schema มีการเปลี่ยน | พัฒนาแอปที่ใช้ migration history |
| `migrate deploy` | ❌ ใช้ migration ที่ commit แล้ว | Apply history ในแต่ละ environment |
| `db push` | ❌ | Prototype หรือทดลอง schema ตาม workflow ที่เลือก |

สำหรับ SQL Server application ใน Workshop นี้ ใช้ migration เป็นหลักเพื่อเก็บลำดับว่า environment เปลี่ยนโครงสร้างมาอย่างไร

```text
Version 1 → Migration A → Version 2 → Migration B → Version 3
```

หากใช้ `db push` ระหว่างทำงานกับ migration history อาจทำให้ development database เกิด drift จึงต้องตรวจสถานะก่อนกลับเข้า workflow migration

---

<a id="migration-history"></a>

## 19. อย่าแก้ Migration เก่าที่ใช้ร่วมกันแล้ว

สมมติมีประวัติแบบย่อ:

```text
001_init
002_add_employee
003_add_employee_email
```

หาก migration `003` ถูกใช้ร่วมกันหรือ deploy แล้ว และต้องการเพิ่ม `phone` ให้แก้ schema และสร้าง migration ใหม่:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts --name add_employee_phone --create-only
```

ตรวจ SQL แล้ว apply ตามขั้นตอนเดิม จะได้ประวัติใหม่ประมาณนี้:

```text
001_init
002_add_employee
003_add_employee_email
004_add_employee_phone
```

ชื่อจริงของ Prisma ใช้ timestamp ตัวเลขด้านบนเป็นเพียงภาพจำลำดับงาน

การแก้ไฟล์ที่ environment อื่น apply ไปแล้ว ทำให้ไฟล์ใน Git ไม่ตรงกับประวัติที่ฐานข้อมูลนั้นบันทึกไว้ จึงควรสร้าง migration ใหม่เพื่อเปลี่ยนต่อจากสถานะเดิม

---

## 20. ถ้าสอง Developer สร้าง Migration พร้อมกัน

สมมติ A เพิ่ม `email` ส่วน B เพิ่ม `phone` จาก baseline เดียวกัน:

```mermaid
flowchart LR
    base["Schema เริ่มต้น"] --> A["Developer A<br/>feature/employee-email<br/>Migration เพิ่ม email"]
    base --> B["Developer B<br/>feature/employee-phone<br/>Migration เพิ่ม phone"]
    A --> review["รวม Schema และตรวจ SQL<br/>พร้อมลำดับ Migration"]
    B --> review
    review --> final["Schema มี email และ phone<br/>ทดสอบ Apply ประวัติที่รวมแล้ว"]
    classDef developer fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef check fill:#fef3c7,stroke:#d97706,color:#78350f
    class A,B developer
    class review check
```

Schema หลังรวมอาจเป็น:

```prisma
model Employee {
  id       Int     @id @default(autoincrement())
  empCode  String  @unique
  name     String
  email    String?
  phone    String?
}
```

หาก migrations ไม่ขัดกันก็อาจใช้ทั้งสองรายการได้ แต่ต้องตรวจ SQL และทดสอบลำดับที่รวมแล้ว โดยเฉพาะเมื่อแต่ละเครื่อง apply migrations ไปคนละลำดับก่อน merge

**Git merge สำเร็จไม่ได้รับประกันว่า migration history จะใช้ร่วมกันได้ทันที**

---

## 21. ถ้า Schema เกิด Conflict

ตัวอย่าง A ต้องการ email แบบ optional แต่ B ต้องการ email แบบ required และ unique:

> ```text
> <<<<<<< HEAD
> email String?
> =======
> email String @unique
> >>>>>>> feature/email-unique
> ```

ใช้แนวทางเดียวกับ Workshop 08:

1. ตัดสินใจตาม requirement ว่า email เป็น optional หรือ required และต้อง unique หรือไม่
2. แก้ `schema.prisma` และลบ conflict markers
3. ตรวจ SQL และ migration history ว่าสอดคล้องกับ schema สุดท้าย
4. ทดสอบกับ development database แล้ว generate Client ใหม่

> [!NOTE]
> สำหรับ SQL Server การใช้ nullable field ร่วมกับ unique constraint มีข้อจำกัดเรื่อง `NULL` จึงต้องออกแบบตามพฤติกรรมฐานข้อมูลจริง ไม่ควรแก้ conflict เป็น `String? @unique` โดยยังไม่ตรวจ requirement และข้อมูลเดิม

---

## 22. Review Migration ที่กระทบข้อมูล

Migration อาจเปลี่ยนข้อมูลหรือข้อจำกัดของข้อมูลผ่านคำสั่ง เช่น:

```sql
DROP COLUMN
ALTER COLUMN
ADD UNIQUE
ADD FOREIGN KEY
```

ด้านบนเป็นชื่อ operation เพื่อใช้สังเกต ไม่ใช่ SQL script ที่นำไปรันได้ทันที

| ประเด็นใน Review | คำถามที่ควรตอบได้ |
|---|---|
| การลบข้อมูล | Column หรือ table ที่ลบมีข้อมูลที่ต้องรักษาหรือไม่ |
| การเปลี่ยนชนิดข้อมูล | ข้อมูลเดิมแปลงได้หรือไม่ |
| Constraint ใหม่ | มีค่าเดิมที่ซ้ำ ว่าง หรืออ้างอิงไม่ถูกต้องหรือไม่ |
| ลำดับ Migration | ใช้กับ history ที่ทีมมีอยู่จริงได้หรือไม่ |
| Application code | แอปรองรับ schema ระหว่าง rollout และหลังเปลี่ยนแล้วหรือไม่ |

PR ที่มี `prisma/migrations/` จึงควรตรวจ SQL ควบคู่กับ TypeScript code

---

<a id="typescript-service"></a>

## 23. TypeScript + Prisma ใน Service

หลังเพิ่ม `email` และ generate Client แล้ว สามารถใช้ field ใน [employeeService.ts](employee-api/src/services/employeeService.ts) ได้ เช่น:

```typescript
import { prisma } from "../utils/config.util.js";

export async function createEmployee(
  empCode: string,
  name: string,
  email?: string,
) {
  return prisma.employee.create({
    data: {
      empCode,
      name,
      ...(email !== undefined ? { email } : {}),
    },
  });
}
```

ตัวอย่างนี้สมมติว่า `prisma` ถูกสร้างด้วย SQL Server adapter ไว้แล้วตามโปรเจกต์แนบ และละ property `email` เมื่อไม่ได้ส่งค่าเข้ามา

Schema เป็นข้อมูลต้นทางสำหรับสร้าง types ทำให้ TypeScript ช่วยตรวจ field และชนิดข้อมูลได้ แต่ไม่ได้แทนการ apply migration หรือทดสอบกับฐานข้อมูล

การเปลี่ยน schema, migration และ application code ที่ใช้ field ใหม่จึงมักอยู่ใน PR เดียวกัน

---

<a id="challenge"></a>

## Workshop Challenge: เพิ่ม Department ให้ Employee

Requirement คือ **Employee สามารถมี department ได้**

### 1. เริ่ม Feature Branch

```bash
git switch main
git pull
git switch -c feature/employee-department
```

### 2. แก้ Schema

```prisma
model Employee {
  id         Int     @id @default(autoincrement())
  empCode    String  @unique
  name       String
  email      String?
  department String?
}
```

หากทำกับโปรเจกต์แนบที่มี `department` แล้ว ให้ศึกษาประวัติ [migration ของ department](employee-api/prisma/migrations/20261221032423_add_employee_department/migration.sql) หรือเลือก field ใหม่สำหรับฝึกตาม requirement ที่กำหนดเอง

### 3. สร้างและตรวจ Migration

สำหรับ baseline ที่ยังไม่มี field นี้:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts --name add_employee_department --create-only
```

ตรวจ `git status`, schema diff และเปิด `migration.sql` ก่อน apply:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
pnpm exec prisma generate --config prisma7.config.ts
```

### 4. Commit และ Push

```bash
git status
git diff
git add prisma/schema.prisma prisma/migrations/
git diff --staged
git commit -m "feat: add employee department field"
git push -u origin feature/employee-department
```

หากมี application code ที่เปลี่ยนตาม field ใหม่ ให้ stage ไฟล์ที่เกี่ยวข้องด้วย

### 5. เปิด PR และตรวจความเข้าใจ

- [ ] เลือก `base: main` และ `compare: feature/employee-department`
- [ ] ตรวจ schema และ SQL ว่าตรง requirement
- [ ] Migration apply กับ development database ได้
- [ ] Generate Client และตรวจ TypeScript code ที่เกี่ยวข้องแล้ว
- [ ] ใน commit ไม่มี `.env`, credential จริง หรือ generated output ที่ทีมเลือก ignore
- [ ] อธิบายขั้นตอนที่ developer คนอื่นต้องทำหลัง pull ได้

---

<a id="quiz"></a>

## คำถามท้าย Workshop 14

ลองตอบเองก่อนเปิดเฉลย:

1. `schema.prisma` ต้อง commit ไหม?
2. `prisma/migrations/` ต้อง commit ไหม?
3. `.env` ต้อง commit ไหม?
4. Developer B ใช้ `git pull` แล้วฐานข้อมูลจะเปลี่ยนเองไหม?
5. B ต้องทำอะไรกับ development database และ Client?
6. Production ใช้ `migrate dev` หรือไม่?
7. Production ใช้คำสั่งอะไรเพื่อ apply pending migrations?
8. Migration ที่ deploy ไปแล้วควรกลับไปแก้ไฟล์เดิมไหม?

<details>
<summary><strong>ดูเฉลย</strong></summary>

1. ต้อง commit เพราะเป็น schema ที่ทีมใช้ร่วมกัน
2. ต้อง commit รวม migration SQL และ metadata ที่เกี่ยวข้องในโฟลเดอร์นี้
3. ไม่ commit ให้แชร์ `.env.example` ที่ไม่มี secret จริงแทน
4. ไม่เปลี่ยน Git รับไฟล์มา แต่ไม่ได้ apply SQL ให้ฐานข้อมูล
5. ติดตั้ง dependency ตาม lockfile เมื่อจำเป็น จากนั้นใช้ `migrate dev` กับ development database และ `prisma generate` เพื่ออัปเดต Client
6. ไม่ใช้ เป็นคำสั่งสำหรับ development
7. ใช้ `prisma migrate deploy` ตาม pipeline ของทีม
8. โดยทั่วไปไม่แก้ migration ที่ใช้ร่วมกันแล้ว ให้สร้าง migration ใหม่เพื่อเปลี่ยนต่อจากประวัติเดิม

</details>

---

<a id="summary"></a>

## สรุป Workshop 14

### สามส่วนที่ต้องสอดคล้องกัน

| ส่วน | ใครจัดการ? | วิธีอัปเดต |
|---|---|---|
| Schema และ Migration Files | Git | Commit / Push / PR / Pull |
| Database Structure | Prisma Migrate | Apply migrations ให้ environment นั้น |
| Generated Client / Types | Prisma generator | `prisma generate` |

### Workflow ตอนสร้างงาน

```bash
git switch main
git pull
git switch -c feature/something
```

แก้ schema แล้วสร้าง migration สำหรับ review:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts --name something --create-only
```

ตรวจ SQL แล้ว apply และ generate:

```bash
pnpm exec prisma migrate dev --config prisma7.config.ts
pnpm exec prisma generate --config prisma7.config.ts
```

จากนั้นตรวจและส่งงาน:

```bash
git status
git diff
git add prisma/schema.prisma prisma/migrations/
git diff --staged
git commit -m "feat: describe the schema change"
git push -u origin feature/something
```

### หลัง Developer คนอื่น Pull

```bash
pnpm install --frozen-lockfile
pnpm exec prisma migrate dev --config prisma7.config.ts
pnpm exec prisma generate --config prisma7.config.ts
```

### ตารางคำสั่งสำคัญ

ทุกคำสั่ง Prisma ในโปรเจกต์แนบระบุ `--config prisma7.config.ts` ตามตัวอย่างด้านบน

| คำสั่ง Prisma | จุดประสงค์ |
|---|---|
| `migrate dev --name <name> --create-only` | สร้าง migration ใหม่เพื่ออ่าน SQL ก่อน apply |
| `migrate dev` | ตรวจ history และ apply ใน development รวมถึงสร้าง migration หากมี schema change เพิ่ม |
| `generate` | สร้าง Client / Types โดยไม่ apply migration |
| `migrate deploy` | Apply pending migrations ใน staging / production |
| `db push` | ปรับ schema ของฐานข้อมูลโดยไม่สร้าง migration history |

> **จำไว้:** Git version control ประวัติการเปลี่ยน Database Schema ผ่านไฟล์ migration ส่วนฐานข้อมูลแต่ละ environment ต้อง apply ประวัตินั้นด้วยขั้นตอนของตัวเอง

**Workshop 15 ถัดไป:** Git + ASP.NET Core / EF Core Migrations — เปรียบเทียบแนวคิด Entity / DbContext → Migration → Git → Developer อื่นรับงาน → อัปเดตฐานข้อมูล

---

## เอกสารอ้างอิง

- [Prisma ORM 7: SQL Server และข้อจำกัดของฐานข้อมูล](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/sql-server)
- [Prisma ORM 7: CLI Reference สำหรับ migrate dev, deploy และ --config](https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference)
- [Prisma ORM 7: Generate Prisma Client](https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/generating-prisma-client)
- [Prisma ORM 7: Development และ Production Migration Workflow](https://www.prisma.io/docs/orm/v7/prisma-migrate/workflows/development-and-production)
