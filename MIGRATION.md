# 🗄 Database Migrations - PlanVibe Pro

This folder holds the migration engines and seed utilities for local and production deployment scenarios.

## 🛠 Prerequisites

Ensure you have configure coordinates for your MongoDB cluster within the root `.env` file:
```bash
MONGO_URI=mongodb://localhost:27017/planvibepro
```

---

## 🚀 Execution Command

To drop legacy records, initialize indices, and populate your database with seed models (Admin accounts, member collaborators, projects, and active tasks):

```bash
# Run the migration from the project root
node backend/scripts/migrate.js
```

---

## 🔑 Default Accounts

After firing the migration command successfully, you can sign in with the following default records:

| Role | Username / Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@pms.com` | `password` |
| **Member** | `member@pms.com` | `password` |
| **Member (Jane)** | `jane@pms.com` | `password` |
| **Member (Bruce)** | `bruce@pms.com` | `password` |

---

## 🔬 Migrations Steps Carried Out Internally

1. **Database connection**: Authenticates against your cloud atlas or local instance.
2. **Collection Flush**: Clears previous redundant mock logs.
3. **Index Synchronizer**: Synchronizes performance index flags (`email`, `project`, `assignedTo`, `status`).
4. **Credential Hashing**: Hashes passwords using `bcryptjs` with salt configurations.
5. **Collection Insertion**: Creates core records with references.


---------------------------------------------------------
🎉 DATABASE MIGRATION AND SEEDING COMPLETED SUCCESSFULLY
---------------------------------------------------------
Default credentials to access this environment:
🔑 Admin Account: admin@pms.com / password
🔑 Member Account: member@pms.com / password