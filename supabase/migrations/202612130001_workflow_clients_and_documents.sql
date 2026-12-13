BEGIN;

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS client_prefix text,
  ADD COLUMN IF NOT EXISTS folder_reference text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS father_name text,
  ADD COLUMN IF NOT EXISTS trading_as text,
  ADD COLUMN IF NOT EXISTS cnic text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS consultant_name text,
  ADD COLUMN IF NOT EXISTS drive_folder_id text,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.clients
  ADD CONSTRAINT clients_prefix_format_check
    CHECK (client_prefix IS NULL OR client_prefix ~ '^[A-Z][A-Z0-9]{0,7}$'),
  ADD CONSTRAINT clients_drive_folder_id_format_check
    CHECK (drive_folder_id IS NULL OR drive_folder_id ~ '^[A-Za-z0-9_-]{10,200}$');

ALTER TABLE public.trademarks
  ADD COLUMN IF NOT EXISTS serial_no text,
  ADD COLUMN IF NOT EXISTS trademark_category text,
  ADD COLUMN IF NOT EXISTS class_description text,
  ADD COLUMN IF NOT EXISTS mark_name text,
  ADD COLUMN IF NOT EXISTS applicant_name text,
  ADD COLUMN IF NOT EXISTS father_name text,
  ADD COLUMN IF NOT EXISTS cnic text,
  ADD COLUMN IF NOT EXISTS issue_date date,
  ADD COLUMN IF NOT EXISTS expiry_date date,
  ADD COLUMN IF NOT EXISTS trading_as text,
  ADD COLUMN IF NOT EXISTS applicant_address text,
  ADD COLUMN IF NOT EXISTS usage_year text,
  ADD COLUMN IF NOT EXISTS consultant_name text,
  ADD COLUMN IF NOT EXISTS consultant_address text,
  ADD COLUMN IF NOT EXISTS tracking_id text,
  ADD COLUMN IF NOT EXISTS drive_folder_id text;

ALTER TABLE public.trademarks
  ADD CONSTRAINT trademarks_drive_folder_id_format_check
    CHECK (drive_folder_id IS NULL OR drive_folder_id ~ '^[A-Za-z0-9_-]{10,200}$');

CREATE INDEX IF NOT EXISTS clients_active_name_idx
  ON public.clients (is_active, name);

CREATE TABLE public.ledger_client_identity_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cms_client_code text NOT NULL REFERENCES public.clients(code) ON DELETE RESTRICT,
  ledger_client_id uuid NOT NULL REFERENCES public.ledger_clients(id) ON DELETE RESTRICT,
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 8 AND 1000),
  linked_by uuid NOT NULL REFERENCES auth.users(id),
  linked_at timestamptz NOT NULL DEFAULT now(),
  unlinked_by uuid REFERENCES auth.users(id),
  unlinked_at timestamptz,
  unlink_reason text,
  CHECK (
    (unlinked_at IS NULL AND unlinked_by IS NULL AND unlink_reason IS NULL)
    OR
    (unlinked_at IS NOT NULL AND unlinked_by IS NOT NULL AND unlink_reason IS NOT NULL
      AND length(trim(unlink_reason)) BETWEEN 8 AND 1000)
  )
);

CREATE UNIQUE INDEX ledger_client_identity_links_active_cms_idx
  ON public.ledger_client_identity_links (cms_client_code) WHERE unlinked_at IS NULL;
CREATE UNIQUE INDEX ledger_client_identity_links_active_ledger_idx
  ON public.ledger_client_identity_links (ledger_client_id) WHERE unlinked_at IS NULL;

CREATE TABLE public.ledger_client_identity_link_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  link_id uuid NOT NULL REFERENCES public.ledger_client_identity_links(id) ON DELETE RESTRICT,
  cms_client_code text NOT NULL,
  ledger_client_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('linked', 'unlinked')),
  reason text NOT NULL,
  changed_by uuid NOT NULL REFERENCES auth.users(id),
  changed_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.link_ledger_client_to_client(
  p_cms_client_code text,
  p_ledger_client_id uuid,
  p_reason text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_link_id uuid;
BEGIN
  IF public.current_brandex_role() <> 'admin' THEN
    RAISE EXCEPTION 'Only an administrator can link client identities';
  END IF;
  IF length(trim(coalesce(p_reason, ''))) < 8 THEN
    RAISE EXCEPTION 'A reason of at least 8 characters is required';
  END IF;

  INSERT INTO public.ledger_client_identity_links (
    cms_client_code, ledger_client_id, reason, linked_by
  ) VALUES (
    p_cms_client_code, p_ledger_client_id, trim(p_reason), auth.uid()
  ) RETURNING id INTO v_link_id;

  INSERT INTO public.ledger_client_identity_link_audit (
    link_id, cms_client_code, ledger_client_id, action, reason, changed_by
  ) VALUES (
    v_link_id, p_cms_client_code, p_ledger_client_id, 'linked', trim(p_reason), auth.uid()
  );

  RETURN v_link_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.unlink_ledger_client_from_client(
  p_link_id uuid,
  p_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_link public.ledger_client_identity_links%ROWTYPE;
BEGIN
  IF public.current_brandex_role() <> 'admin' THEN
    RAISE EXCEPTION 'Only an administrator can unlink client identities';
  END IF;
  IF length(trim(coalesce(p_reason, ''))) < 8 THEN
    RAISE EXCEPTION 'A reason of at least 8 characters is required';
  END IF;

  SELECT * INTO v_link
  FROM public.ledger_client_identity_links
  WHERE id = p_link_id AND unlinked_at IS NULL
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active identity link was found';
  END IF;

  UPDATE public.ledger_client_identity_links
  SET unlinked_at = now(), unlinked_by = auth.uid(), unlink_reason = trim(p_reason)
  WHERE id = p_link_id;
  INSERT INTO public.ledger_client_identity_link_audit (
    link_id, cms_client_code, ledger_client_id, action, reason, changed_by
  ) VALUES (
    v_link.id, v_link.cms_client_code, v_link.ledger_client_id, 'unlinked', trim(p_reason), auth.uid()
  );
END;
$$;

CREATE TABLE public.workflow_document_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id uuid NOT NULL,
  trademark_id text NOT NULL REFERENCES public.trademarks(id) ON DELETE RESTRICT,
  event_type text NOT NULL CHECK (event_type IN ('started', 'completed', 'failed', 'drive_folder_validated')),
  summary text NOT NULL CHECK (length(trim(summary)) BETWEEN 1 AND 500),
  actor_id uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, event_type)
);

CREATE INDEX workflow_document_events_case_idx
  ON public.workflow_document_events (trademark_id, created_at DESC);

CREATE TABLE public.workflow_generated_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL,
  trademark_id text NOT NULL REFERENCES public.trademarks(id) ON DELETE RESTRICT,
  document_type text NOT NULL CHECK (document_type IN ('TM-1', 'TM-48')),
  document_name text NOT NULL CHECK (length(trim(document_name)) BETWEEN 1 AND 255),
  drive_file_id text NOT NULL CHECK (drive_file_id ~ '^[A-Za-z0-9_-]{10,200}$'),
  drive_url text NOT NULL CHECK (drive_url ~ '^https://(drive|docs)\.google\.com/'),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (request_id, document_type),
  UNIQUE (drive_file_id)
);

CREATE INDEX workflow_generated_documents_case_idx
  ON public.workflow_generated_documents (trademark_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.prevent_workflow_document_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Workflow document history is append-only';
END;
$$;

CREATE TRIGGER workflow_document_events_append_only
  BEFORE UPDATE OR DELETE ON public.workflow_document_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_workflow_document_audit_mutation();

CREATE TRIGGER workflow_generated_documents_append_only
  BEFORE UPDATE OR DELETE ON public.workflow_generated_documents
  FOR EACH ROW EXECUTE FUNCTION public.prevent_workflow_document_audit_mutation();

CREATE TRIGGER ledger_client_identity_link_audit_append_only
  BEFORE UPDATE OR DELETE ON public.ledger_client_identity_link_audit
  FOR EACH ROW EXECUTE FUNCTION public.prevent_workflow_document_audit_mutation();

ALTER TABLE public.ledger_client_identity_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_client_identity_link_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_document_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workflow_generated_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY ledger_client_identity_links_read
  ON public.ledger_client_identity_links FOR SELECT TO authenticated
  USING (true);

CREATE POLICY ledger_client_identity_link_audit_read
  ON public.ledger_client_identity_link_audit FOR SELECT TO authenticated
  USING (true);

CREATE POLICY workflow_document_events_read
  ON public.workflow_document_events FOR SELECT TO authenticated
  USING (true);

CREATE POLICY workflow_document_events_admin_insert
  ON public.workflow_document_events FOR INSERT TO authenticated
  WITH CHECK (public.current_brandex_role() = 'admin' AND actor_id = auth.uid());

CREATE POLICY workflow_generated_documents_read
  ON public.workflow_generated_documents FOR SELECT TO authenticated
  USING (true);

CREATE POLICY workflow_generated_documents_admin_insert
  ON public.workflow_generated_documents FOR INSERT TO authenticated
  WITH CHECK (public.current_brandex_role() = 'admin' AND created_by = auth.uid());

GRANT SELECT ON public.ledger_client_identity_links,
  public.ledger_client_identity_link_audit TO authenticated;
GRANT SELECT, INSERT ON public.workflow_document_events,
  public.workflow_generated_documents TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.ledger_client_identity_link_audit_id_seq,
  public.workflow_document_events_id_seq TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_ledger_client_to_client(text, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlink_ledger_client_from_client(uuid, text) TO authenticated;
REVOKE ALL ON FUNCTION public.link_ledger_client_to_client(text, uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.unlink_ledger_client_from_client(uuid, text) FROM PUBLIC, anon;

COMMIT;
