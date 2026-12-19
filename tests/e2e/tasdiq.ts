import { openDb } from "@/db";
import { createLocalUser, ownerRepo } from "@/db/repo";
import { confirmAsk } from "@/server/session";

/** Botda raqamni tanlagan odam o'rnida: do'koni bor, saytga hali kirmagan. Ishlatish: tasdiq.ts <so'rov> <raqam> */
const db = openDb("var/e2e/sinov.db");
const id = createLocalUser(db);
ownerRepo(db, id).addTableShop({ marketplace: "other", name: "Botdagi do'kon", commission: 0, delivery: 0 });
process.stdout.write(confirmAsk(db, process.argv[2]!, Number(process.argv[3]), id));
db.close();
