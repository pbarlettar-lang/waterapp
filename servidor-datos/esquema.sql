-- Base de datos de Water App, etapa 1: Crew y puntaje. "fila" es el orden que el dato tiene en la hoja.
-- Aquí nunca llegan códigos WA-, celulares, correos ni ubicaciones: cada persona es su CU-.
CREATE TABLE IF NOT EXISTS persona (fila INTEGER PRIMARY KEY, u TEXT, nom TEXT, ap TEXT, av TEXT, cap INTEGER, est INTEGER, dentro INTEGER, acepto INTEGER, amigo INTEGER, adm INTEGER, ciu TEXT, cp TEXT);
CREATE INDEX IF NOT EXISTS persona_u ON persona (u);
CREATE TABLE IF NOT EXISTS pub (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, q TEXT, tipo TEXT, t TEXT, lu TEXT, p REAL, nota INTEGER, est TEXT, mot TEXT, f INTEGER, x INTEGER, vid TEXT, dur REAL, g TEXT, gc TEXT, pv INTEGER, casa TEXT);
CREATE INDEX IF NOT EXISTS pub_id ON pub (id);
CREATE INDEX IF NOT EXISTS pub_f ON pub (f);
CREATE INDEX IF NOT EXISTS pub_u ON pub (u, f);
CREATE TABLE IF NOT EXISTS voto (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, n INTEGER, f INTEGER, ver INTEGER);
CREATE INDEX IF NOT EXISTS voto_id ON voto (id);
CREATE INDEX IF NOT EXISTS voto_u ON voto (u);
CREATE TABLE IF NOT EXISTS com (fila INTEGER PRIMARY KEY, id TEXT, post TEXT, u TEXT, q TEXT, t TEXT, est TEXT, f INTEGER, a TEXT);
CREATE INDEX IF NOT EXISTS com_post ON com (post);
CREATE INDEX IF NOT EXISTS com_u ON com (u);
CREATE TABLE IF NOT EXISTS etiq (fila INTEGER PRIMARY KEY, post TEXT, u TEXT, est TEXT, de TEXT, f INTEGER);
CREATE INDEX IF NOT EXISTS etiq_post ON etiq (post);
CREATE INDEX IF NOT EXISTS etiq_u ON etiq (u);
CREATE TABLE IF NOT EXISTS rep (fila INTEGER PRIMARY KEY, tipo TEXT, id TEXT, de TEXT, est TEXT, sin INTEGER);
CREATE INDEX IF NOT EXISTS rep_de ON rep (de);
CREATE TABLE IF NOT EXISTS blq (fila INTEGER PRIMARY KEY, a TEXT, b TEXT);
CREATE INDEX IF NOT EXISTS blq_a ON blq (a);
CREATE INDEX IF NOT EXISTS blq_b ON blq (b);
CREATE TABLE IF NOT EXISTS sigue (fila INTEGER PRIMARY KEY, a TEXT, b TEXT, si INTEGER, f INTEGER);
CREATE INDEX IF NOT EXISTS sigue_a ON sigue (a, b);
CREATE INDEX IF NOT EXISTS sigue_b ON sigue (b);
-- noticias de News y enlaces de lo que publica Water Pro
CREATE TABLE IF NOT EXISTS noti (fila INTEGER PRIMARY KEY, id TEXT, te TEXT, me TEXT, en TEXT, pu INTEGER, re TEXT);
CREATE INDEX IF NOT EXISTS noti_id ON noti (id);
-- lo que cada quien guardó, cuántos vieron cada story (nunca quiénes) y quién está en cada group
CREATE TABLE IF NOT EXISTS guarda (fila INTEGER PRIMARY KEY, u TEXT, id TEXT, f INTEGER);
CREATE INDEX IF NOT EXISTS guarda_u ON guarda (u);
CREATE TABLE IF NOT EXISTS vista (fila INTEGER PRIMARY KEY, id TEXT, n INTEGER);
CREATE INDEX IF NOT EXISTS vista_id ON vista (id);
CREATE TABLE IF NOT EXISTS grupo (fila INTEGER PRIMARY KEY, u TEXT, g TEXT, si INTEGER);
CREATE INDEX IF NOT EXISTS grupo_u ON grupo (u);
CREATE TABLE IF NOT EXISTS retofoto (fila INTEGER PRIMARY KEY, id TEXT, sem INTEGER);
CREATE INDEX IF NOT EXISTS retofoto_sem ON retofoto (sem);
CREATE TABLE IF NOT EXISTS punto (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, ti TEXT, t TEXT, est TEXT, f INTEGER, d TEXT, lat REAL, lon REAL, q TEXT);
CREATE INDEX IF NOT EXISTS punto_id ON punto (id);
CREATE INDEX IF NOT EXISTS punto_u ON punto (u);
CREATE TABLE IF NOT EXISTS pvoto (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, a INTEGER, f INTEGER);
CREATE INDEX IF NOT EXISTS pvoto_id ON pvoto (id);
CREATE INDEX IF NOT EXISTS pvoto_u ON pvoto (u);
CREATE TABLE IF NOT EXISTS pfoto (fila INTEGER PRIMARY KEY, punto TEXT, u TEXT, est TEXT, f INTEGER, id TEXT, p REAL);
CREATE INDEX IF NOT EXISTS pfoto_u ON pfoto (u);
-- rutas a mano para todos (ve=1). El trazado (p) solo va con la etapa 2; de las privadas (ve=0) solo se sabe que existen
CREATE TABLE IF NOT EXISTS ruta (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, t TEXT, f INTEGER, ve INTEGER, d TEXT, p TEXT, q TEXT);
CREATE INDEX IF NOT EXISTS ruta_id ON ruta (id);
CREATE INDEX IF NOT EXISTS ruta_u ON ruta (u);
CREATE TABLE IF NOT EXISTS rvoto (fila INTEGER PRIMARY KEY, id TEXT, u TEXT, a INTEGER, f INTEGER);
CREATE INDEX IF NOT EXISTS rvoto_id ON rvoto (id);
CREATE INDEX IF NOT EXISTS rvoto_u ON rvoto (u);
-- lo que suma puntos y no nace en Crew ni en el mapa: escuela, invitado, capitan
CREATE TABLE IF NOT EXISTS logro (fila INTEGER PRIMARY KEY, u TEXT, k TEXT, n INTEGER, f INTEGER, a INTEGER, id TEXT, t TEXT);
CREATE INDEX IF NOT EXISTS logro_u ON logro (u);
-- la tabla de posiciones, ya calculada por Juego.gs (n: total, s: esta semana)
CREATE TABLE IF NOT EXISTS gente (fila INTEGER PRIMARY KEY, u TEXT, q TEXT, av TEXT, n INTEGER, s INTEGER);
CREATE TABLE IF NOT EXISTS pasa (fila INTEGER PRIMARY KEY, x TEXT);
-- etapa 2 (vacías mientras BASE_MAPA esté apagada): total de quienes pusieron puntos y rutas, quién reportó qué (nunca el texto), cursos y el mar de hoy
CREATE TABLE IF NOT EXISTS total (fila INTEGER PRIMARY KEY, u TEXT, n INTEGER);
CREATE INDEX IF NOT EXISTS total_u ON total (u);
CREATE TABLE IF NOT EXISTS reporta (fila INTEGER PRIMARY KEY, id TEXT, u TEXT);
CREATE TABLE IF NOT EXISTS curso (fila INTEGER PRIMARY KEY, u TEXT, k TEXT, n INTEGER);
CREATE INDEX IF NOT EXISTS curso_u ON curso (u);
CREATE TABLE IF NOT EXISTS cvis (fila INTEGER PRIMARY KEY, u TEXT);
CREATE TABLE IF NOT EXISTS tope (fila INTEGER PRIMARY KEY, u TEXT, q TEXT, n INTEGER, cap INTEGER);
CREATE TABLE IF NOT EXISTS mar (fila INTEGER PRIMARY KEY, u TEXT, z TEXT, si INTEGER);
CREATE INDEX IF NOT EXISTS mar_u ON mar (u);
CREATE TABLE IF NOT EXISTS pron (fila INTEGER PRIMARY KEY, z TEXT, dia TEXT, x TEXT);
-- votos ya sumados por publicación o comentario; los mantienen los disparadores de abajo
CREATE TABLE IF NOT EXISTS cuenta (id TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0, s INTEGER NOT NULL DEFAULT 0);
CREATE TRIGGER IF NOT EXISTS voto_mas AFTER INSERT ON voto BEGIN INSERT INTO cuenta (id,n,s) VALUES (NEW.id, NEW.n<>0, NEW.n) ON CONFLICT(id) DO UPDATE SET n=n+excluded.n, s=s+excluded.s; END;
CREATE TRIGGER IF NOT EXISTS voto_menos AFTER DELETE ON voto BEGIN UPDATE cuenta SET n=n-(OLD.n<>0), s=s-OLD.n WHERE id=OLD.id; END;
CREATE TRIGGER IF NOT EXISTS voto_cambia AFTER UPDATE ON voto BEGIN UPDATE cuenta SET n=n-(OLD.n<>0), s=s-OLD.n WHERE id=OLD.id; INSERT INTO cuenta (id,n,s) VALUES (NEW.id, NEW.n<>0, NEW.n) ON CONFLICT(id) DO UPDATE SET n=n+excluded.n, s=s+excluded.s; END;
-- control: qué tan nuevo es cada pedazo recibido, el estado general y la clave compartida
CREATE TABLE IF NOT EXISTS trozo (t TEXT, d INTEGER, v INTEGER, PRIMARY KEY (t, d));
CREATE TABLE IF NOT EXISTS estado (id INTEGER PRIMARY KEY, x TEXT, v INTEGER);
CREATE TABLE IF NOT EXISTS clave (id INTEGER PRIMARY KEY, s TEXT NOT NULL);
