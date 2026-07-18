# Drift Task Manager — Іске қосу нұсқаулығы (Windows / Mac / Linux)

Бұл нұсқаулық жобаны үш операциялық жүйеде де іске қосуға, тексеруге және ақаулықтарды жоюға арналған.

---

## 0. Алдын ала керек нәрсе (барлық ОС үшін бірдей)

1. **Node.js v18+** орнатылған болуы керек.
   Тексеру: терминалда/cmd-де `node -v` деп жаз. `v18` немесе жоғары шықса — жақсы.
   Жоқ болса: https://nodejs.org → LTS нұсқасын жүкте.

2. **MongoDB Atlas есептік жазбасы** (тегін):
   - https://mongodb.com/atlas → Sign up → Create a free cluster (M0)
   - **Database Access** → Add New Database User → username/password ойлап тап, **жаттап ал**
   - **Network Access** → Add IP Address → **Allow Access from Anywhere** (`0.0.0.0/0`)
   - **Database** бетінде → Connect → Drivers → connection string-ті көшір. Мысалы:
     ```
     mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/taskmanager?retryWrites=true&w=majority
     ```
     `USERNAME` және `PASSWORD`-ды нақты мәндерге ауыстыруды **ұмытпа**.

---

## 1. WINDOWS

### 1.1 Терминал ашу
`Win + R` → `cmd` жаз → Enter. Немесе PowerShell (Win + X → "Windows PowerShell").

### 1.2 Жобаны дайындау
```cmd
cd Downloads
:: zip файлды осы жерге шешіп қой (Extract All арқылы), сосын:
cd drift-task-manager
npm install
copy .env.example .env
```

### 1.3 `.env` файлын өңдеу
`.env` файлын Notepad-пен аш:
```cmd
notepad .env
```
Мынадай етіп толтыр:
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/taskmanager?retryWrites=true&w=majority
JWT_SECRET=meningJWTsekretim12345_kez_kelgen_uzin_jol
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5000
```
Сақтап жап (Ctrl+S, Notepad терезесін жап).

### 1.4 Іске қосу
```cmd
npm run seed
npm run dev
```
Терминалда көрінуі керек:
```
MongoDB connected: cluster0-shard-...
Server running in development mode on port 5000
```

### 1.5 Тексеру
Браузерде аш: `http://localhost:5000`

API-ды PowerShell-мен тексеру (жаңа PowerShell терезесінде, сервер жұмыс істеп тұрғанда):
```powershell
cd drift-task-manager
powershell -ExecutionPolicy Bypass -File api_test.ps1
```

### Windows-та жиі шығатын қателер
| Қате | Шешімі |
|---|---|
| `'npm' is not recognized` | Node.js орнатылмаған немесе PATH-қа қосылмаған. Node.js-ті қайта орнат, компьютерді қайта жүктеп көр. |
| `EADDRINUSE: port 5000` | Сол порт басқа процесте бос емес. `.env`-де `PORT=5001` қой, немесе `netstat -ano \| findstr :5000` арқылы процесті тауып өлтір. |
| PowerShell-де script жұмыс істемейді | `-ExecutionPolicy Bypass` флагын ұмытпа (жоғарыдағы команда дәл сол себепті). |

---

## 2. macOS

### 2.1 Терминал ашу
`Cmd + Space` → "Terminal" жаз → Enter.

### 2.2 Node.js орнату (егер жоқ болса)
```bash
brew install node
```
(`brew` жоқ болса алдымен: https://brew.sh)

### 2.3 Жобаны дайындау
```bash
cd ~/Downloads
unzip drift-task-manager.zip -d drift-task-manager
cd drift-task-manager
npm install
cp .env.example .env
```

### 2.4 `.env` файлын өңдеу
```bash
nano .env
```
(немесе `open -e .env` арқылы TextEdit-пен)

Мазмұны Windows бөліміндегідей болсын (жоғарыдан көшір). Nano-да сақтау: `Ctrl+O`, Enter, шығу: `Ctrl+X`.

### 2.5 Іске қосу
```bash
npm run seed
npm run dev
```

### 2.6 Тексеру
Браузерде: `http://localhost:5000`

API тексеру (жаңа Terminal табында):
```bash
cd ~/Downloads/drift-task-manager
chmod +x api_test.sh
./api_test.sh
```

### macOS-та жиі шығатын қателер
| Қате | Шешімі |
|---|---|
| `command not found: npm` | Node орнатылмаған. `brew install node` қайта жүргіз, терминалды қайта аш. |
| `EADDRINUSE: port 5000` | `lsof -i :5000` арқылы процесті тап, `kill -9 <PID>` арқылы өлтір, немесе `.env`-де порт өзгерт. |
| `permission denied: ./api_test.sh` | `chmod +x api_test.sh` команда жасамай тұрып жіберілмеген. |

---

## 3. LINUX (Ubuntu/Debian негізді)

### 3.1 Терминал ашу
`Ctrl + Alt + T`

### 3.2 Node.js орнату (егер жоқ болса)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 3.3 Жобаны дайындау
```bash
cd ~/Downloads
unzip drift-task-manager.zip -d drift-task-manager
cd drift-task-manager
npm install
cp .env.example .env
```

### 3.4 `.env` файлын өңдеу
```bash
nano .env
```
Мазмұны жоғарыдағыдай (Windows бөлімінен көшір).

### 3.5 Іске қосу
```bash
npm run seed
npm run dev
```

### 3.6 Тексеру
Браузерде: `http://localhost:5000`

```bash
chmod +x api_test.sh
./api_test.sh
```

### Linux-та жиі шығатын қателер
| Қате | Шешімі |
|---|---|
| `EACCES` npm орнатқанда | `sudo npm install` қолданба — оның орнына nvm арқылы Node орнатуды қарастыр. |
| `EADDRINUSE: port 5000` | `sudo lsof -i :5000` → `kill -9 <PID>` |
| MongoDB қосылмайды | Atlas-та Network Access тексер, серверден интернетке шығу бар-жоғын тексер. |

---

## 4. Барлық ОС үшін ортак: толық функционалды тексеру чек-листі

Сервер іске қосылғаннан кейін, браузерде `http://localhost:5000` ашып, ретімен жаса:

**Auth**
- [ ] Sign up арқылы жаңа аккаунт аш
- [ ] Logout, сосын Login арқылы қайта кір
- [ ] Қате парольмен кіруге тырыс — қате хабар шығуы керек
- [ ] Бос/қате email форматпен тіркелуге тырыс — клиент валидация қатесі шығуы керек

**CRUD**
- [ ] "+ New task" → тапсырма қос (категория мен due date қоса ал)
- [ ] Тапсырманы ашып статус/приоритет/категория/мерзім өзгерт, сақта
- [ ] Тапсырманы өшір (растау модалы шығуы керек)

**Categories (Profile бетінде)**
- [ ] Топ навигациядан "Profile" бетін аш
- [ ] Жаңа категория қос (атауы + түс таңда)
- [ ] Категорияны тапсырмаға тағайында, Dashboard-та түрлі-түсті чип көрінсін
- [ ] Категорияны өшір — тапсырмалар сақталып, категориясыз болып қалсын

**Profile**
- [ ] Аккаунт аты, email, "Member since", статистика көрінсін
- [ ] Display name өзгерт, сақта
- [ ] Change password: қате ағымдағы парольмен → қате; дұрыс парольмен → сәтті

**Search / Filter / Sort / Pagination**
- [ ] Іздеу жолына сөз жаз — нәтиже сүзілсін
- [ ] Status, Priority, Category dropdown — сүзілсін
- [ ] Sort dropdown — реттелу өзгерсін (Due soonest, Priority, Title...)
- [ ] Overdue тапсырма қосып (өткен күн), "overdue" badge/санауыш көрінсін
- [ ] 10+ тапсырма қосып, page нөмірлерін бас

**Analytics**
- [ ] Dashboard санауыштары (total/pending/active/done/overdue) бүкіл базаны көрсетсін (тек ағымдағы бетті емес)
- [ ] Completion rate жолағы дұрыс пайызды көрсетсін

**Local Storage**
- [ ] Light/Dark теманы ауыстыр, бетті жаңарт (F5) — тема сақталуы керек
- [ ] Фильтр/сорт қойып, бетті жаңарт — сақталуы керек

**Responsive**
- [ ] Браузерде F12 → device toolbar → mobile/tablet өлшемін таңда — layout бұзылмасын

**API + сапа**
- [ ] `npm test` → барлық тест өтеді (in-memory MongoDB, интернет қажет емес)
- [ ] `npm run lint` → қате жоқ
- [ ] `/api/docs` ашылып, Swagger UI-дан сұрау жіберуге болады
- [ ] Token-сіз `/api/tasks`-ке сұрау → 401
- [ ] Басқа адамның task-ын ID арқылы алуға тырыс → 404 (ownership scope)

**Docker (қаласаң)**
- [ ] `docker compose up --build` → app + MongoDB көтеріліп, `http://localhost:5000` ашылады

Осының барлығы өтсе — жоба толық жұмыс істейді деген сөз.
