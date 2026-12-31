-- Internal agency operations, no client portal records modified.
CREATE TABLE IF NOT EXISTS public.lucber_agency_tasks (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint REFERENCES public.lucber_client_projects(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 150),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=2000),
 assignee text NOT NULL DEFAULT '' CHECK(char_length(assignee)<=160),
 priority text NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high')),
 status text NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','doing','done','archived')),
 due_on date, created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lucber_agency_subscriptions (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 title text NOT NULL CHECK(char_length(title) BETWEEN 2 AND 120),
 currency text NOT NULL CHECK(currency IN ('ARS','USD')),
 amount_cents bigint NOT NULL CHECK(amount_cents BETWEEN 1 AND 100000000000),
 next_due_on date NOT NULL, billing_day integer NOT NULL CHECK(billing_day BETWEEN 1 AND 31),
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','cancelled')),
 latest_charge_id bigint REFERENCES public.lucber_project_charges(id),
 notes text NOT NULL DEFAULT '' CHECK(char_length(notes)<=1000),
 created_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.lucber_agency_time (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 description text NOT NULL CHECK(char_length(description) BETWEEN 2 AND 150),
 worked_on date NOT NULL, minutes integer NOT NULL CHECK(minutes BETWEEN 1 AND 1440),
 currency text NOT NULL CHECK(currency IN ('ARS','USD')),
 hourly_cents bigint NOT NULL CHECK(hourly_cents BETWEEN 0 AND 100000000000),
 recorded_by text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), voided_at timestamptz
);
CREATE TABLE IF NOT EXISTS public.lucber_agency_expense_links (
 expense_id bigint PRIMARY KEY REFERENCES public.lucber_crm_expenses(id),
 project_id bigint NOT NULL REFERENCES public.lucber_client_projects(id),
 linked_by text NOT NULL, linked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lucber_agency_tasks_due ON public.lucber_agency_tasks(status,due_on);
CREATE INDEX IF NOT EXISTS lucber_agency_subscriptions_due ON public.lucber_agency_subscriptions(status,next_due_on);
CREATE INDEX IF NOT EXISTS lucber_agency_time_project ON public.lucber_agency_time(project_id,worked_on);
ALTER TABLE public.lucber_agency_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_agency_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_agency_time ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucber_agency_expense_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.lucber_agency_tasks,public.lucber_agency_subscriptions,public.lucber_agency_time,public.lucber_agency_expense_links FROM PUBLIC;
