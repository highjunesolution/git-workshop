# Workshop 12: Pull Request + Code Review

> ส่งงานผ่าน Feature Branch เปิด Pull Request รับข้อเสนอแนะ และรวมงานเข้า `main` อย่างเป็นขั้นตอน

จาก Workshop 10–11 เราสร้าง commit และ push local branch ขึ้น GitHub ได้แล้ว บทนี้จะต่อยอดไปสู่ **Pull Request (PR)** และ **Code Review** ซึ่งเป็น workflow ที่ใช้ในการทำงานร่วมกับทีม

| เมื่อจบบทนี้ | สิ่งที่ทำได้ |
|---|---|
| **เปิด PR** | เลือก `base` และ `compare` ถูกต้อง พร้อมเขียน Title และ Description |
| **รับ Review** | ตรวจ diff ตอบข้อเสนอแนะ และ push งานแก้เข้า PR เดิม |
| **รวมงาน** | แยกความต่างของ Merge commit, Squash และ Rebase |
| **ปิดงาน** | อัปเดต local `main` ลบ feature branch และ cleanup remote-tracking references |

## สารบัญ

- [1–3: แนวคิด Pull Request และ workflow ของทีม](#pr-concepts)
- [4–8: เตรียม Feature และเปิด PR](#create-pr)
- [9–10: เขียน Title และ Description](#pr-description)
- [11–15: Code Review จนถึง Merge](#review)
- [16–18: อัปเดต Local และลบ Branch](#cleanup)
- [19–20: เปรียบเทียบ Merge Methods](#merge-methods)
- [21–22: Local Merge vs PR และ workflow จริง](#team-workflow)
- [23–24: อัปเดต Feature เมื่อ Main มีงานใหม่](#update-feature)
- [25: Workshop Challenge](#challenge)
- [สรุปและตารางคำสั่ง](#summary)

---

<a id="pr-concepts"></a>

## 1. Pull Request คืออะไร?

สมมติมี branch `main` และเราแยกงานออกไปทำใน `feature/employee-search` เมื่อทำงานเสร็จ สามารถ push feature branch ขึ้น GitHub ก่อน:

```bash
git push -u origin feature/employee-search
```

ตอนนี้ GitHub มี branch `main` และ `feature/employee-search` ส่วนชื่อ `origin/main` และ `origin/feature/employee-search` คือ remote-tracking references ที่เก็บในเครื่องเรา

จากนั้นเปิด **Pull Request** เพื่อเสนอว่า:

> ขอรวมการเปลี่ยนแปลงจาก `feature/employee-search` เข้า `main`

PR เป็นพื้นที่ให้ทีมตรวจ diff พูดคุย ทดสอบ และอนุมัติก่อนรวมงาน

### ภาพรวม Workflow

```mermaid
flowchart TD
    main["เริ่มจาก main ล่าสุด"] --> feature["สร้าง Feature Branch"]
    feature --> work["แก้ไฟล์และ Commit"]
    work --> push["Push Feature ขึ้น GitHub"]
    push --> pr["เปิด Pull Request"]
    pr --> review["Code Review และ Checks ที่ตั้งไว้"]
    review --> ready{"พร้อม Merge หรือยัง?"}
    ready -->|ต้องแก้ไข| fix["แก้ใน Feature เดิม<br/>Commit แล้ว Push เพิ่ม"]
    fix --> review
    ready -->|ผ่านเงื่อนไขของ Repository| merge["Merge เข้า main บน GitHub"]
    merge --> sync["Pull main กลับ Local<br/>แล้ว Cleanup Branch"]
    classDef local fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef remote fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f
    class main,feature,work,fix,sync local
    class push,pr,review,merge remote
    class ready decision
```

> [!IMPORTANT]
> Push feature branch ขึ้น GitHub แล้ว **ยังไม่ได้หมายความว่างานเข้า `main`** ต้องมีขั้นตอนรวมงานอีกครั้ง

แผนภาพในบทนี้ใช้ Mermaid ดูเป็นภาพได้บน GitHub หรือ Markdown Preview ที่รองรับ Mermaid

---

## 2. ทำไมเรียกว่า Pull Request?

ให้มองจากฝั่ง repository ปลายทาง เรากำลังขอให้ผู้ดูแล branch ปลายทาง **ดึงการเปลี่ยนแปลงจาก branch ของเราเข้าไป** จึงเรียกว่า Pull Request

PR เป็นกระบวนการเสนอและตรวจงานบนแพลตฟอร์ม ไม่ใช่ชื่ออื่นของคำสั่ง `git pull` ใน Terminal

บน GitLab จะใช้คำว่า **Merge Request (MR)** ซึ่งมีแนวคิดใกล้เคียงกัน

---

## 3. ทำไมไม่ Merge Local แล้ว Push Main เลย?

ทางเทคนิคสามารถทำแบบนี้ได้ หากมีสิทธิ์และ repository อนุญาต:

```bash
git switch main
git merge feature/employee-search
git push
```

วิธีนี้เหมาะกับบางโปรเจกต์ที่ทำคนเดียว แต่การรวมและ push ตรงเข้า `main` ไม่มีขั้นตอน PR review ในตัว

เมื่อทำงานเป็นทีม PR จะช่วยรวมสิ่งเหล่านี้ไว้ในจุดเดียว:

- **Review:** ตรวจความถูกต้องและคุณภาพของโค้ด
- **Discussion:** อธิบายเหตุผลและพูดคุยเรื่องแนวทาง
- **Automated checks:** รัน test หรือ CI หาก repository ตั้งค่าไว้
- **Approval:** รับการอนุมัติตามกฎของทีม
- **History:** เก็บบริบทการเปลี่ยนแปลงและข้อเสนอแนะไว้กับ PR

> [!NOTE]
> PR ไม่ได้สร้าง test หรือบังคับ approval ให้อัตโนมัติ ทีมต้องตั้งค่า CI, branch protection หรือ ruleset ตาม workflow ที่ต้องการ

---

<a id="create-pr"></a>

## 4. เริ่ม Workshop

เข้า repository เดิม ตรวจสอบงานค้าง แล้วกลับมาอัปเดต `main`:

```bash
cd git-workshop
git status
git switch main
git pull
git status
```

ควรเห็น:

```text
nothing to commit, working tree clean
```

> [!NOTE]
> บทนี้สมมติว่า remote ชื่อ `origin`, branch หลักชื่อ `main` และตั้ง upstream แล้ว หากมีงานค้าง ให้ commit หรือ stash ก่อนเริ่ม

ตัวอย่าง Lab ใช้ไฟล์ JavaScript `.js` หากฝึกต่อด้วยไฟล์ TypeScript `.ts` ที่มีอยู่ในโฟลเดอร์นี้ ให้ปรับชื่อไฟล์ในคำสั่ง `git add` ให้ตรงกับไฟล์ที่ใช้

---

## 5. สร้าง Feature Branch

เราจะเพิ่ม **Employee Search** โดยแยกงานออกจาก `main`:

```bash
git switch -c feature/employee-search
git branch
```

ควรเห็นประมาณนี้:

```text
* feature/employee-search
  main
```

หากเคยสร้าง branch ชื่อนี้จากบทก่อนแล้ว ให้ใช้ชื่อใหม่ เช่น `feature/employee-search-pr` และใช้ชื่อนั้นให้สอดคล้องกันตลอด Lab

---

## 6. สร้าง Feature

สร้างไฟล์ `employee-search.js` แล้วใส่โค้ด:

```javascript
const employees = [
    { id: 1, name: "Somchai" },
    { id: 2, name: "Somsak" },
    { id: 3, name: "Anan" }
];

function searchEmployee(name) {
    return employees.filter(employee =>
        employee.name
            .toLowerCase()
            .includes(name.toLowerCase())
    );
}

console.log(searchEmployee("som"));
```

ตรวจสอบไฟล์ที่เปลี่ยน:

```bash
git status
git diff
```

> [!TIP]
> ถ้าไฟล์ใหม่ยังเป็น untracked คำสั่ง `git diff` ปกติจะยังไม่แสดงเนื้อหา ให้ stage ไฟล์ แล้วตรวจด้วย `git diff --staged`

Stage และตรวจ diff ก่อน commit:

```bash
git add employee-search.js
git diff --staged
git commit -m "feat: add employee search"
```

---

## 7. Push Feature Branch

ตรวจสอบ upstream:

```bash
git branch -vv
```

หากยังไม่เคยตั้ง upstream อาจเห็น:

```text
* feature/employee-search abc1234 feat: add employee search
```

Push พร้อมตั้ง upstream:

```bash
git push -u origin feature/employee-search
```

ตรวจสอบอีกครั้ง:

```bash
git branch -vv
```

ตัวอย่างผลลัพธ์:

```text
* feature/employee-search abc1234 [origin/feature/employee-search] feat: add employee search
```

ตอนนี้ feature อยู่บน GitHub แล้ว แต่ยังไม่ได้รวมเข้า `main`

---

## 8. เปิด Pull Request บน GitHub

เข้า repository บน GitHub แล้วเลือก **Compare & pull request** หากมี banner แสดง หรือเข้า **Pull requests → New pull request**

ตรวจสอบสองช่องสำคัญก่อนสร้าง PR:

| ช่อง | เลือก Branch | ความหมาย |
|---|---|---|
| **base** | `main` | Branch ปลายทางที่จะรับการเปลี่ยนแปลง |
| **compare** | `feature/employee-search` | Branch ต้นทางที่มีงานของเรา |

```mermaid
flowchart LR
    feature["compare / head<br/>feature/employee-search<br/>Branch ที่มีงานของเรา"]
    pr["Pull Request<br/>เสนอให้รวมการเปลี่ยนแปลง"]
    main["base<br/>main<br/>Branch ที่จะรับงาน"]
    feature --> pr --> main
    classDef source fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef target fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef request fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class feature source
    class pr request
    class main target
```

ตรวจรายการ commit และ diff ว่าเป็นงานที่ต้องการส่ง แล้วกรอก Title และ Description ตามหัวข้อถัดไป จากนั้นเลือก **Create pull request**

---

<a id="pr-description"></a>

## 9. PR Title

ตั้งชื่อให้อ่านแล้วรู้ว่าการเปลี่ยนแปลงนี้ทำอะไร เช่น:

```text
Add employee search feature
```

หรือใช้รูปแบบ Conventional Commits:

```text
feat: add employee search
```

หลีกเลี่ยงชื่อที่ไม่บอกขอบเขตงาน เช่น `update`, `test`, `new code`, `changes` หรือ `final`

---

## 10. PR Description

Description ควรช่วยให้ reviewer เข้าใจ **ทำอะไร ทำไมต้องทำ ทดสอบอย่างไร และมีข้อจำกัดอะไร**

ตัวอย่างสำหรับ feature เริ่มต้น:

```markdown
## Why

Allow users to find employees by part of their name.

## Changes

- Add employee search by name.
- Match names without case sensitivity.
- Support partial matching.

## Testing

- Search "som": returns Somchai and Somsak.
- Search "SOM": returns the same employees.
- Search "unknown": returns an empty array.

## Notes

- Empty-input behavior still needs review.
```

ระบุผลทดสอบตามที่ตรวจจริง หากยังไม่ได้ทดสอบ ให้บอกไว้ตรง ๆ ในโปรเจกต์จริงอาจเพิ่ม `Related issue: #123` เพื่อเชื่อมบริบทของงาน

---

<a id="review"></a>

## 11. Code Review คืออะไร?

Reviewer เปิดแท็บ **Files changed** เพื่อตรวจ diff เช่น:

```diff
+function searchEmployee(name) {
+    return employees.filter(employee =>
+        employee.name.toLowerCase().includes(name.toLowerCase())
+    );
+}
```

ข้อเสนอแนะอาจเป็น:

> ควร handle กรณี `name` เป็น `undefined` หรือค่าว่างไหม?

หรือ:

> เปลี่ยนชื่อเป็น `searchEmployeesByName` จะสื่อว่าคืนผลหลายรายการได้ชัดขึ้นไหม?

Code Review คือการช่วยกันตรวจคุณภาพของงาน โดยพิจารณาเรื่องต่าง ๆ เช่น:

| ประเด็น | สิ่งที่ตรวจ |
|---|---|
| **Bug / Requirement** | โค้ดทำงานถูกต้องและตรงโจทย์หรือไม่ |
| **Security** | มีข้อมูลลับหรือช่องโหว่ที่ควรแก้หรือไม่ |
| **Readability / Maintainability** | อ่าน เข้าใจ และแก้ต่อได้ง่ายหรือไม่ |
| **Performance** | มีการทำงานที่สิ้นเปลืองโดยไม่จำเป็นหรือไม่ |
| **Coding Standard** | สอดคล้องกับรูปแบบที่ทีมใช้หรือไม่ |

---

## 12. เมื่อ Reviewer ขอให้แก้

ในโค้ดเริ่มต้น `undefined` จะทำให้เรียก `toLowerCase()` ไม่ได้ ส่วน `""` จะ match ทุกชื่อ สมมติทีมต้องการให้ input ว่างคืน `[]` ให้กลับไปแก้ใน branch เดิม:

```bash
git switch feature/employee-search
```

แก้ฟังก์ชันเป็น:

```javascript
function searchEmployee(name) {
    if (!name) {
        return [];
    }

    return employees.filter(employee =>
        employee.name
            .toLowerCase()
            .includes(name.toLowerCase())
    );
}
```

ตัวอย่างนี้รับ keyword เป็น string และเพิ่ม guard สำหรับค่าว่างหรือ falsy input ยังไม่ได้ตรวจ input ทุกชนิดหรือจัดการช่องว่างล้วน

ตรวจ diff จากนั้น commit และ push:

```bash
git diff
git add employee-search.js
git diff --staged
git commit -m "fix: handle empty employee search"
git push
```

ครั้งนี้ไม่ต้องใช้ `-u` เพราะตั้ง upstream แล้ว และไม่ต้องปิด PR เดิมเพื่อเปิดใหม่

หลังแก้ ให้ตรวจกรณี `"som"`, `"SOM"`, `"unknown"`, `""` และ `undefined` อีกครั้ง แล้วอัปเดตผลใน PR Description หรือ comment ตอบ reviewer

---

## 13. PR อัปเดตอัตโนมัติ

PR ติดตามการเปลี่ยนแปลงของ **head branch** ไม่ได้จำกัดอยู่ที่ commit แรกที่ใช้เปิด PR เมื่อ push commit ใหม่เข้า `feature/employee-search` PR เดิมจึงอัปเดตด้วย

```mermaid
sequenceDiagram
    participant D as Developer
    participant B as Feature Branch บน GitHub
    participant P as PR เดิม
    participant R as Reviewer
    D->>B: Push commit แรก
    D->>P: เปิด PR เข้า main
    R->>P: Review และเสนอให้แก้ input ว่าง
    D->>D: แก้โค้ดและ Commit ใน Feature เดิม
    D->>B: git push
    B-->>P: เพิ่ม Commit และอัปเดต Diff
    Note over P: ใช้ PR เดิม ไม่ต้องเปิดใหม่
    R->>P: ตรวจงานที่แก้เพิ่มเติม
```

ตัวอย่าง PR หลัง push เพิ่ม:

```text
PR #15: feature/employee-search → main

Commit 1: feat: add employee search
Commit 2: fix: handle empty employee search
```

---

## 14. Approve และผลการ Review

Reviewer สามารถส่งผล review ได้สามรูปแบบหลัก:

| ผล Review | ความหมาย |
|---|---|
| **Comment** | ให้ข้อเสนอแนะโดยยังไม่ได้อนุมัติหรือขอให้แก้แบบเป็นทางการ |
| **Approve** | เห็นด้วยกับการเปลี่ยนแปลงที่ตรวจแล้ว |
| **Request changes** | ขอให้แก้ประเด็นที่ระบุก่อนรวมงาน |

Repository อาจตั้งเงื่อนไขก่อน merge เช่น ต้องมี 1–2 approvals, CI ผ่าน และจัดการ unresolved conversations ให้ครบ เงื่อนไขที่บังคับใช้ขึ้นอยู่กับกฎของ repository

> [!NOTE]
> ผู้เขียน PR ไม่สามารถ approve PR ของตัวเองได้ หากฝึกคนเดียว ให้ตรวจ diff และ comment ของตัวเอง แล้ว merge ได้เมื่อมีสิทธิ์และกฎของ repository อนุญาต หากตั้ง required approval ต้องให้ reviewer อีกคนตรวจ

เมื่อ push งานแก้เพิ่ม บาง repository อาจยกเลิก approval เดิมและให้ review ใหม่ตามการตั้งค่า

---

## 15. Merge PR

เมื่อได้รับ review และผ่านเงื่อนไขที่ repository กำหนด ผู้มีสิทธิ์สามารถเลือกวิธี merge และยืนยันบน GitHub ได้

หากใช้วิธี Merge commit จะเห็นปุ่มประมาณ **Merge pull request** ส่วนวิธีอื่นจะมีชื่ออย่าง **Squash and merge** หรือ **Rebase and merge** ตามที่ repository เปิดใช้งาน

หลัง merge สำเร็จ **`main` บน GitHub มี feature แล้ว** แต่ local `main` ในเครื่องเรายังต้องอัปเดตอีกครั้ง

---

<a id="cleanup"></a>

## 16. อัปเดต Local Main หลัง Merge

การ merge PR บน GitHub ไม่ได้เปลี่ยน branch ในเครื่องเราอัตโนมัติ กลับมาที่ Terminal:

```bash
git switch main
git fetch origin
git status
```

อาจเห็นข้อความ เช่น:

```text
Your branch is behind 'origin/main' by 3 commits.
```

จำนวน commit ขึ้นอยู่กับ history และวิธี merge ที่เลือก ให้นำงานใหม่ลงมา:

```bash
git pull
```

ตอนนี้ local `main` จึงมีงานที่ merge แล้ว

---

## 17. ลบ Feature Branch

หลัง PR ถูก merge และไม่ต้องใช้งาน branch เดิมต่อ สามารถเลือก **Delete branch** บน GitHub เพื่อลบ remote feature branch

จากนั้นขณะอยู่บน local `main` ที่อัปเดตแล้ว ให้ลบ local feature branch:

```bash
git branch -d feature/employee-search
git branch
```

หากไม่มี branch อื่นอยู่ ผลลัพธ์จะเหลือ:

```text
* main
```

> [!NOTE]
> การลบ remote branch และ local branch เป็นคนละขั้นตอน หากใช้ Squash หรือ Rebase merge บางกรณี `git branch -d` อาจแจ้งว่า branch ยังไม่ fully merged เพราะ commit hash ต่างกัน ให้ตรวจว่า PR merge แล้ว งานอยู่ใน `main` และไม่มีงานค้างใน branch ก่อนตัดสินใจลบต่อ ไม่ต้องฝืนลบเพื่อทำ Lab ให้ครบ

---

## 18. Remote Branch ถูกลบแล้ว แต่ Local ยังเห็น

แม้ลบ feature branch บน GitHub แล้ว เมื่อใช้:

```bash
git branch -r
```

อาจยังเห็น:

```text
origin/feature/employee-search
```

เพราะเครื่องเรายังเก็บ remote-tracking reference เก่าอยู่ ให้ cleanup ด้วย:

```bash
git fetch origin --prune
```

หรือรูปแบบสั้น:

```bash
git fetch -p origin
```

จากนั้นตรวจสอบอีกครั้ง:

```bash
git branch -r
```

Reference ของ branch ที่ถูกลบบน remote จะหายไป

> [!TIP]
> `--prune` ลบ reference ที่เลิกมีอยู่บน remote ตามการตั้งค่า fetch ไม่ได้ลบ local feature branch ให้แทน `git branch -d`

---

<a id="merge-methods"></a>

## 19. Merge Methods บน GitHub

วิธีหลักที่อาจพบมีสามแบบ โดย repository อาจเปิดให้ใช้เพียงบางวิธี

### Merge Commit

เก็บ commit ของ feature ไว้ และสร้าง merge commit เช่น `M` เพื่อรวม history:

```text
A → B → C ───── M
         \     /
          D → E
```

เห็นเส้นทางของ feature branch และจุดรวมงานชัดเจน

### Squash and Merge

รวมการเปลี่ยนแปลงจากหลาย commit ของ feature เป็น commit ใหม่หนึ่งรายการบน `main`:

```text
Feature: D → E → F → G
         feat / fix / validation / docs

Main:    A → B → C → H
```

`H` อาจใช้ข้อความ `feat: add employee search` ทำให้ history ของ `main` อ่านเป็นหนึ่ง commit ต่อ PR

### Rebase and Merge

นำ commit ของ feature ไปต่อบน base branch เป็น commit ใหม่ โดยไม่มี merge commit:

```text
A → B → C → D' → E' → F'
```

History เป็นเส้นตรง และบน GitHub commit ที่นำเข้าด้วยวิธีนี้จะมี hash ใหม่ ส่วนแนวคิด rebase จะเรียนละเอียดใน Workshop 24

### เปรียบเทียบด้วยกราฟ

กราฟต่อไปนี้สมมติว่า feature มี commit `D` และ `E` โดยมีจุดเริ่มร่วมกันที่ `C`:

```mermaid
flowchart TB
    subgraph mergeCommit["Merge commit: เก็บ Commit เดิมและเพิ่ม M"]
        direction LR
        mC((C)) --> mD((D)) --> mE((E)) --> mM["M<br/>main"]
        mC --> mM
    end
    subgraph squash["Squash: รวมงานของ D และ E เป็น H"]
        direction LR
        sC((C)) --> sH["H<br/>main"]
    end
    subgraph rebaseMerge["Rebase: นำงานมาต่อเป็น Commit ใหม่"]
        direction LR
        rC((C)) --> rD["D'"] --> rE["E'<br/>main"]
    end
    classDef result fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class mM,sH,rE result
```

---

## 20. ควรใช้แบบไหน?

| วิธี | ภาพจำ | สิ่งที่ควรพิจารณา |
|---|---|---|
| **Merge commit** | เก็บ history ของ feature และจุดรวมงาน | เหมาะเมื่ออยากเห็นเส้นทาง branch เดิม |
| **Squash and merge** | หนึ่ง PR กลายเป็นหนึ่ง commit บน base | อ่านภาพรวมง่าย แต่ไม่เก็บ commit ย่อยเดิมไว้ในสาย `main` |
| **Rebase and merge** | Commit เรียงต่อกันเป็นเส้นตรง | ไม่มี merge commit และ commit ที่นำเข้ามี hash ใหม่ |

หากทำงานคนเดียวและต้องการอ่านงานเป็นราย PR สามารถพิจารณา Squash and merge ได้ ส่วนการทำงานในองค์กรให้ยึด workflow และวิธีที่ repository ของทีมอนุญาต

---

<a id="team-workflow"></a>

## 21. Local Merge vs Pull Request

### แบบที่ 1: Merge ใน Local แล้ว Push Main

```bash
git switch main
git merge feature/login
git push
```

```text
Feature → Local main → Push → Remote main
```

### แบบที่ 2: Push Feature แล้วเปิด Pull Request

```bash
git push -u origin feature/login
```

จากนั้นดำเนินการบน GitHub:

```text
Remote feature → PR → Review / Checks → Merge → Remote main
```

| ประเด็น | Local Merge แล้ว Push Main | Pull Request |
|---|---|---|
| จุดที่รวมงาน | เครื่องเรา | GitHub |
| Review และ Discussion | ต้องจัดกระบวนการเพิ่มเติม | มีพื้นที่ตรวจ diff และสนทนาใน PR |
| Approval | ไม่มีขั้นตอน PR approval ในตัว | ตั้งให้ต้องมี reviewer อนุมัติได้ |
| CI / Policy | ขึ้นอยู่กับการตั้งค่ารับ push | แสดงและบังคับ checks ก่อน merge ได้ตามการตั้งค่า |
| เหมาะกับ | งานที่ repository อนุญาตให้รวมโดยตรง | งานที่ต้องตรวจร่วมกันและเก็บบริบทการตัดสินใจ |

Direct push ไม่ได้ข้ามกฎของ repository ได้เสมอไป หาก `main` มีกฎบังคับ PR หรือจำกัดสิทธิ์ การ push โดยตรงอาจถูกปฏิเสธ

---

## 22. Workflow สำหรับ Repository ที่ใช้ PR

### เริ่มงาน

```bash
git switch main
git pull
git switch -c feature/employee-search
```

### ทำงานและ Commit

```bash
git status
git diff
git add .
git diff --staged
git commit -m "feat: add employee search"
```

### Push แล้วเปิด PR

```bash
git push -u origin feature/employee-search
```

บน GitHub เลือก `compare: feature/employee-search` และ `base: main`

### แก้ตาม Review

แก้ไฟล์ ตรวจ diff และผลการทำงาน แล้ว:

```bash
git add .
git diff --staged
git commit -m "fix: handle empty search"
git push
```

### หลัง Merge บน GitHub

```bash
git switch main
git pull
git branch -d feature/employee-search
git fetch origin --prune
```

ลบ remote feature branch บน GitHub ด้วยหากยังอยู่ ส่วนกรณี local ลบด้วย `-d` ไม่สำเร็จ ให้ตรวจตามข้อควรทราบในหัวข้อ 17

---

<a id="update-feature"></a>

## 23. ถ้า Main มีงานใหม่ระหว่างทำ Feature

สมมติแตก feature จาก `C` และสร้าง `D`, `E` ระหว่างนั้นคนอื่น merge งาน `F`, `G` เข้า `main`:

```text
          D → E        feature
         /
A → B → C → F → G      main บน GitHub
```

ก่อนเปิด PR หรือระหว่าง review อาจต้องนำ `main` ล่าสุดมารวมกับ feature:

```bash
git switch feature/employee-search
git fetch origin
git merge origin/main
```

หากมี conflict ให้แก้เหมือน Workshop 08 และทำ merge ให้เสร็จ จากนั้น:

```bash
git push
```

PR เดิมจะอัปเดตตาม feature branch ที่ push เพิ่ม

```mermaid
flowchart LR
    C((C)) --> D((D)) --> E["E<br/>Feature เดิม"]
    C --> F((F)) --> G["G<br/>origin/main หลัง Fetch"]
    E --> M["M<br/>Feature หลัง Merge origin/main"]
    G --> M
    M --> P["Push Feature<br/>อัปเดต PR เดิม"]
    classDef feature fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef main fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef merged fill:#ede9fe,stroke:#7c3aed,color:#4c1d95
    class E feature
    class G main
    class M,P merged
```

> [!IMPORTANT]
> ในขั้นตอนนี้เราอยู่บน **feature branch** จึงเป็นการนำ `main` ล่าสุดเข้า feature ยังไม่ได้ merge PR เข้า `main`

---

## 24. ทำไม Merge `origin/main` แทน `main`?

เมื่อ fetch สำเร็จ `origin/main` คือข้อมูล remote `main` ล่าสุดที่เพิ่งรับมา แต่ local `main` อาจยังไม่ได้ pull

เปรียบเทียบสองวิธีที่ให้ผลสอดคล้องกัน หาก local `main` ไม่มีงานเพิ่มของตัวเองและ remote ยังไม่เปลี่ยนระหว่างขั้นตอน:

### วิธี A: Fetch แล้วใช้ Remote-tracking Branch

```bash
git switch feature/employee-search
git fetch origin
git merge origin/main
```

### วิธี B: อัปเดต Local Main ก่อน แล้วนำเข้า Feature

```bash
git switch main
git pull
git switch feature/employee-search
git merge main
```

| วิธี | จุดที่ควรจำ |
|---|---|
| **A** | ใช้ข้อมูลที่เพิ่ง fetch มา ไม่ต้องสลับไปอัปเดต local `main` |
| **B** | อัปเดต local `main` ก่อน แล้ว merge `main` เข้า feature อ่านขั้นตอนได้ตรงไปตรงมา |

ทั้งสองวิธีรวมงานเข้า **branch ปัจจุบัน** เสมอ ตรวจด้วย `git branch` หรือ `git status` ก่อน merge และ push feature อีกครั้งเมื่อรวมงานเสร็จ

---

<a id="challenge"></a>

## 25. Workshop Challenge

ลองทำ workflow เต็มรอบด้วย **Department Search**

### 1. สร้าง Branch จาก Main ล่าสุด

```bash
git switch main
git pull
git switch -c feature/department-search
```

หากมี branch ชื่อนี้อยู่แล้ว ให้ใช้ชื่อใหม่สำหรับรอบฝึกนี้

### 2. สร้าง Feature

สร้างไฟล์ `department-search.js`:

```javascript
const departments = [
    "IT",
    "HR",
    "Production",
    "Accounting"
];

function searchDepartment(keyword) {
    return departments.filter(department =>
        department
            .toLowerCase()
            .includes(keyword.toLowerCase())
    );
}

console.log(searchDepartment("it"));
```

### 3. ตรวจ Diff, Commit และ Push

```bash
git add department-search.js
git diff --staged
git commit -m "feat: add department search"
git push -u origin feature/department-search
```

### 4. เปิด Pull Request

บน GitHub ตั้งค่า:

| ช่อง | ค่า |
|---|---|
| **base** | `main` |
| **compare** | `feature/department-search` |
| **Title** | `feat: add department search` |

เขียน Description อธิบายการค้นหา พร้อมผลทดสอบที่ตรวจจริง และเปิด PR

### 5. จำลองการแก้ตาม Review

กลับมาแก้ฟังก์ชันเดิมใน local feature branch:

```javascript
function searchDepartment(keyword) {
    if (!keyword) {
        return [];
    }

    return departments.filter(department =>
        department
            .toLowerCase()
            .includes(keyword.toLowerCase())
    );
}
```

ตรวจ diff และทดสอบ จากนั้น commit และ push:

```bash
git diff
git add department-search.js
git diff --staged
git commit -m "fix: handle empty department search"
git push
```

กลับไปดู PR เดิม ควรเห็น commit ใหม่และ diff ที่อัปเดตแล้ว

### 6. Review และ Merge

ตรวจ diff ให้ครบ รับ review หากมีผู้ร่วมฝึก และ merge PR เมื่อผ่านเงื่อนไขของ repository

หากฝึกคนเดียว ไม่ต้องพยายาม approve PR ตัวเอง ให้ตรวจงานและ merge ตามสิทธิ์และกฎที่ใช้

### 7. อัปเดต Local และ Cleanup

ลบ remote feature branch บน GitHub เมื่อไม่ใช้งานแล้ว จากนั้น:

```bash
git switch main
git pull
git branch -d feature/department-search
git fetch origin --prune
```

หาก `-d` แจ้งว่ายังไม่ fully merged หลัง Squash หรือ Rebase ให้ตรวจสอบตามหัวข้อ 17 ก่อน

### ตรวจสอบความเข้าใจ

- [ ] เลือก `base` เป็น branch ที่รับงาน และ `compare` เป็น branch ที่มีงานได้
- [ ] Push commit ใหม่แล้วเห็น PR เดิมอัปเดต โดยไม่ต้องเปิด PR ใหม่
- [ ] แยก Push Feature ออกจาก Merge เข้า `main` ได้
- [ ] หลัง merge บน GitHub ต้อง pull เพื่ออัปเดต local `main`
- [ ] เข้าใจความต่างระหว่างลบ local branch, ลบ remote branch และ prune reference
- [ ] อธิบายผลของ Merge commit, Squash และ Rebase ต่อ history ได้

---

<a id="summary"></a>

## สรุป Workshop 12

### Workflow หลัก

```text
Main ล่าสุด
    ↓
สร้าง Feature Branch → ทำงาน → Commit → Push Feature
    ↓
เปิด Pull Request → Code Review / Checks
    ↓
แก้ไข + Push เพิ่มเข้า PR เดิม
    ↓
ผ่านเงื่อนไขของ Repository → Merge PR
    ↓
Pull Main กลับ Local → ลบ Feature Branch → Prune References
```

### ตารางคำสั่งที่ควรจำ

| คำสั่ง / การทำงาน | จุดประสงค์ |
|---|---|
| `git switch -c feature/<name>` | สร้างและสลับไปทำงานใน feature branch |
| `git diff --staged` | ตรวจเนื้อหาที่กำลังจะ commit |
| `git push -u origin feature/<name>` | ส่ง feature ขึ้น remote พร้อมตั้ง upstream |
| เปิด PR บน GitHub | เสนอรวม feature เข้า base branch พร้อมพื้นที่ review |
| `git push` ขณะอยู่ feature | ส่ง commit เพิ่มและอัปเดต PR เดิม |
| `git switch main` แล้ว `git pull` | รับงานที่ merge บน GitHub กลับมาใน local `main` |
| `git branch -d feature/<name>` | ลบ local feature branch เมื่อ Git ตรวจว่า merge แล้ว |
| `git fetch origin --prune` | อัปเดตข้อมูลและลบ remote-tracking references ที่ไม่มีบน remote แล้ว |
| `git merge origin/main` ขณะอยู่ feature | นำข้อมูล `main` ที่ fetch ล่าสุดเข้ามาใน feature |

> **จำไว้:** Push feature คือส่ง commit ไปยัง feature branch บน remote ส่วน Pull Request คือการเสนอรวมงานเข้าอีก branch พร้อมกระบวนการตรวจงาน

หาก repository ใช้ PR workflow ให้แยกงานใน feature branch ส่งขึ้น remote แล้วใช้ PR เป็นจุดรวมงานเข้า `main` ตามกฎของทีม

**Workshop 13 ถัดไป:** นำ Git ไปใช้กับโปรเจกต์ Node.js / Express ตั้งแต่ไฟล์ที่ควร commit, `.env`, `node_modules/`, การแบ่ง feature/API ไปจนถึงการเปิด PR

---

## เอกสารอ้างอิง

- [GitHub: เริ่มต้นใช้งาน Pull Request และอัปเดตงานตาม Review](https://docs.github.com/en/pull-requests/get-started/pull-request-quickstart)
- [GitHub: การ Review และข้อจำกัดในการ Approve PR ของตัวเอง](https://docs.github.com/en/pull-requests/how-tos/review-pull-requests/reviewing-proposed-changes-in-a-pull-request)
- [GitHub: เปรียบเทียบ Merge Methods](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/about-merge-methods-on-github)
