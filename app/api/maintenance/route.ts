import { env } from "cloudflare:workers";

type Body = Record<string, unknown>;
const db = () => (env as unknown as { DB: D1Database }).DB;
const json = (data: unknown, status = 200) => Response.json(data, { status });
const now = () => new Date().toISOString();
const num = (v: unknown) => Number(v || 0);
const str = (v: unknown) => String(v ?? "").trim();

async function snapshot() {
  const D = db();
  const [equipment, maintainers, stock, plans, orders, tasks, parts, attachments] = await Promise.all([
    D.prepare("SELECT * FROM equipment ORDER BY code").all(),
    D.prepare("SELECT id,name,specialty,active FROM maintainers ORDER BY name").all(),
    D.prepare("SELECT * FROM stock_cards ORDER BY code").all(),
    D.prepare(`SELECT p.*,e.code equipment_code,e.name equipment_name FROM maintenance_plans p JOIN equipment e ON e.id=p.equipment_id ORDER BY p.next_due_at`).all(),
    D.prepare(`SELECT w.*,e.code equipment_code,e.name equipment_name,m.name maintainer_name
      FROM work_orders w JOIN equipment e ON e.id=w.equipment_id LEFT JOIN maintainers m ON m.id=w.maintainer_id ORDER BY w.id DESC`).all(),
    D.prepare(`SELECT a.*,e.code equipment_code,e.name equipment_name FROM autonomous_tasks a JOIN equipment e ON e.id=a.equipment_id ORDER BY a.due_date,a.id`).all(),
    D.prepare(`SELECT p.*,s.code stock_code,s.name stock_name,s.unit FROM work_order_parts p JOIN stock_cards s ON s.id=p.stock_card_id`).all(),
    D.prepare("SELECT * FROM attachments ORDER BY id DESC").all()
  ]);
  const all = orders.results as Record<string, unknown>[];
  const done = all.filter(o => o.status === "Tamamlandı");
  const called = done.filter(o => o.response_minutes != null);
  const planned = done.filter(o => o.type === "Planlı");
  const metrics = {
    open: all.filter(o => o.status !== "Tamamlandı").length,
    urgent: all.filter(o => o.status !== "Tamamlandı" && o.priority === "Acil").length,
    completed: done.length,
    avgResponse: called.length ? Math.round(called.reduce((s,o) => s + num(o.response_minutes), 0) / called.length) : 0,
    compliance: planned.length ? Math.round(planned.filter(o => o.completed_at).length / planned.length * 100) : 100,
    downtime: done.reduce((s,o) => s + num(o.downtime_minutes), 0)
  };
  return { equipment: equipment.results, maintainers: maintainers.results, stock: stock.results, plans: plans.results, orders: all, tasks: tasks.results, parts: parts.results, attachments: attachments.results, metrics };
}

export async function GET() { try { return json(await snapshot()); } catch (e) { return json({ error: String(e) }, 500); } }

export async function POST(request: Request) {
  try {
    const b = await request.json<Body>(); const action = str(b.action); const D = db();
    if (action === "fault") {
      const called = Boolean(b.called), stamp = now(), count = await D.prepare("SELECT COUNT(*) n FROM work_orders").first<{n:number}>();
      const number = `IE-${new Date().getUTCFullYear()}-${String(num(count?.n)+101).padStart(4,"0")}`;
      await D.prepare(`INSERT INTO work_orders(number,type,source,equipment_id,title,description,priority,status,requested_by,call_at,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`).bind(number,"Arıza",called?"Çağrılı":"Çağrısız",num(b.equipmentId),str(b.title),str(b.description),str(b.priority)||"Normal","Açık",str(b.requestedBy)||"Operatör",called?stamp:null,stamp).run();
    } else if (action === "start") {
      const pinHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str(b.pin)));
      const hash = [...new Uint8Array(pinHash)].map(x=>x.toString(16).padStart(2,"0")).join("");
      const maintainer = await D.prepare("SELECT id FROM maintainers WHERE pin_hash=? AND active=1").bind(hash).first<{id:number}>();
      if (!maintainer) return json({ error: "Geçersiz veya pasif bakımcı PIN'i." }, 400);
      const order = await D.prepare("SELECT call_at FROM work_orders WHERE id=?").bind(num(b.orderId)).first() as {call_at:string|null} | null;
      const stamp = now(), response = order?.call_at ? Math.max(0,Math.round((Date.parse(stamp)-Date.parse(order.call_at))/60000)) : null;
      await D.prepare("UPDATE work_orders SET status='Müdahalede',maintainer_id=?,intervention_at=?,response_minutes=? WHERE id=?").bind(maintainer.id,stamp,response,num(b.orderId)).run();
    } else if (action === "complete") {
      const orderId=num(b.orderId), stockId=num(b.stockId), qty=num(b.quantity);
      if (stockId && qty) {
        const card=await D.prepare("SELECT quantity FROM stock_cards WHERE id=?").bind(stockId).first<{quantity:number}>();
        if (!card || card.quantity < qty) return json({error:"Seçilen stok kartında yeterli miktar yok."},400);
        await D.batch([
          D.prepare("UPDATE stock_cards SET quantity=quantity-? WHERE id=?").bind(qty,stockId),
          D.prepare("INSERT INTO work_order_parts(work_order_id,stock_card_id,quantity) VALUES(?,?,?)").bind(orderId,stockId,qty)
        ]);
      }
      const stamp=now();
      await D.prepare("UPDATE work_orders SET status='Tamamlandı',completed_at=?,resolution=?,downtime_minutes=? WHERE id=?").bind(stamp,str(b.resolution),num(b.downtime),orderId).run();
      if (str(b.attachmentPath)) await D.prepare("INSERT INTO attachments(work_order_id,name,path,type) VALUES(?,?,?,?)").bind(orderId,str(b.attachmentName)||"Bakım belgesi",str(b.attachmentPath),str(b.attachmentType)||"Dosya").run();
      const order=await D.prepare("SELECT plan_id FROM work_orders WHERE id=?").bind(orderId).first<{plan_id:number|null}>();
      if(order?.plan_id) await D.prepare("UPDATE maintenance_plans SET next_due_at=date(?, '+'||period_days||' day') WHERE id=?").bind(stamp,order.plan_id).run();
    } else if (action === "plan") {
      await D.prepare("INSERT INTO maintenance_plans(equipment_id,title,period_days,estimated_minutes,instructions,next_due_at) VALUES(?,?,?,?,?,?)")
        .bind(num(b.equipmentId),str(b.title),num(b.periodDays),num(b.estimatedMinutes)||60,str(b.instructions),str(b.nextDueAt)).run();
    } else if (action === "sync") {
      const due=await D.prepare(`SELECT p.* FROM maintenance_plans p WHERE p.active=1 AND date(p.next_due_at)<=date('now') AND NOT EXISTS(SELECT 1 FROM work_orders w WHERE w.plan_id=p.id AND w.status!='Tamamlandı')`).all<Record<string,unknown>>();
      for(const p of due.results) {
        const count=await D.prepare("SELECT COUNT(*) n FROM work_orders").first<{n:number}>(), number=`IE-${new Date().getUTCFullYear()}-${String(num(count?.n)+101).padStart(4,"0")}`;
        await D.prepare(`INSERT INTO work_orders(number,type,source,equipment_id,plan_id,title,description,priority,status,requested_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(number,"Planlı","Plan",p.equipment_id,p.id,p.title,p.instructions,"Normal","Açık","Sistem",now()).run();
      }
    } else if (action === "equipment") {
      await D.prepare("INSERT INTO equipment(code,name,location,criticality,status) VALUES(?,?,?,?,?)").bind(str(b.code),str(b.name),str(b.location),str(b.criticality)||"Orta","Aktif").run();
    } else if (action === "stock") {
      await D.prepare("INSERT INTO stock_cards(code,name,unit,quantity,minimum) VALUES(?,?,?,?,?)").bind(str(b.code),str(b.name),str(b.unit)||"Adet",num(b.quantity),num(b.minimum)).run();
    } else if (action === "task") {
      await D.prepare("INSERT INTO autonomous_tasks(equipment_id,title,shift,due_date) VALUES(?,?,?,?)").bind(num(b.equipmentId),str(b.title),str(b.shift),str(b.dueDate)).run();
    } else if (action === "task_done") {
      await D.prepare("UPDATE autonomous_tasks SET status='Tamamlandı',completed_by=? WHERE id=?").bind(str(b.completedBy)||"Operatör",num(b.taskId)).run();
    } else return json({error:"Bilinmeyen işlem."},400);
    return json(await snapshot());
  } catch(e) { return json({error:String(e)},500); }
}
