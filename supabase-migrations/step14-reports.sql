-- ============================================================
-- Step 14: Reports & Analytics RPC functions
-- Run this in Supabase SQL Editor.
-- ============================================================

-- Financial report
CREATE OR REPLACE FUNCTION get_financial_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_billed', (
      SELECT COALESCE(SUM(amount),0) FROM invoices
      WHERE firm_id = p_firm_id AND status != 'draft'
        AND invoice_date BETWEEN p_start_date AND p_end_date
    ),
    'total_collected', (
      SELECT COALESCE(SUM(amount),0) FROM payments
      WHERE firm_id = p_firm_id
        AND payment_date BETWEEN p_start_date AND p_end_date
    ),
    'total_outstanding', (
      SELECT COALESCE(SUM(amount - COALESCE(paid_amount,0)),0) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
    ),
    'overdue_count', (
      SELECT COUNT(*) FROM invoices
      WHERE firm_id = p_firm_id AND status IN ('unpaid','partial','overdue')
        AND due_date < CURRENT_DATE
    ),
    'collection_rate', (
      SELECT CASE WHEN COALESCE(SUM(amount),0) = 0 THEN 0
        ELSE ROUND(SUM(COALESCE(paid_amount,0))::NUMERIC / SUM(amount)::NUMERIC * 100, 1) END
      FROM invoices WHERE firm_id = p_firm_id AND status != 'draft'
        AND invoice_date BETWEEN p_start_date AND p_end_date
    ),
    'monthly_breakdown', (
      SELECT COALESCE(jsonb_agg(row ORDER BY (row->>'month_label')), '[]'::jsonb)
      FROM (
        SELECT jsonb_build_object(
          'month_label', TO_CHAR(DATE_TRUNC('month', d), 'YYYY-MM'),
          'collected', (SELECT COALESCE(SUM(amount),0) FROM payments
            WHERE firm_id = p_firm_id AND DATE_TRUNC('month',payment_date) = d),
          'billed', (SELECT COALESCE(SUM(amount),0) FROM invoices
            WHERE firm_id = p_firm_id AND status != 'draft'
              AND DATE_TRUNC('month',invoice_date) = d)
        ) AS row
        FROM generate_series(
          DATE_TRUNC('month', p_start_date::TIMESTAMP),
          DATE_TRUNC('month', p_end_date::TIMESTAMP),
          interval '1 month'
        ) d
      ) s
    ),
    'by_payment_method', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'method', payment_method,
        'amount', SUM(amount),
        'count', COUNT(*)
      )), '[]'::jsonb)
      FROM payments WHERE firm_id = p_firm_id
        AND payment_date BETWEEN p_start_date AND p_end_date
      GROUP BY payment_method
    ),
    'top_clients_by_payment', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'client_name', client_name,
        'total_paid', total_paid
      ) ORDER BY total_paid DESC), '[]'::jsonb)
      FROM (
        SELECT c.full_name AS client_name, SUM(p.amount) AS total_paid
        FROM payments p
        JOIN invoices i ON i.id = p.invoice_id
        JOIN clients c ON c.id = i.client_id
        WHERE p.firm_id = p_firm_id
          AND p.payment_date BETWEEN p_start_date AND p_end_date
        GROUP BY c.full_name
        ORDER BY SUM(p.amount) DESC
        LIMIT 8
      ) s
    ),
    'overdue_list', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'invoice_id', i.id,
        'invoice_number', i.invoice_number,
        'client_name', c.full_name,
        'client_phone', c.phone,
        'amount', i.amount - COALESCE(i.paid_amount,0),
        'due_date', i.due_date,
        'days_overdue', CURRENT_DATE - i.due_date
      ) ORDER BY i.due_date), '[]'::jsonb)
      FROM invoices i
      JOIN clients c ON c.id = i.client_id
      WHERE i.firm_id = p_firm_id
        AND i.status IN ('unpaid','partial','overdue')
        AND i.due_date < CURRENT_DATE
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_financial_report(UUID, DATE, DATE) TO authenticated;

-- Cases report
CREATE OR REPLACE FUNCTION get_case_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_cases', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND created_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'active_cases', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND status IN ('active','pending','hearing','judgement_pending')
    ),
    'closed_this_period', (
      SELECT COUNT(*) FROM cases WHERE firm_id = p_firm_id
        AND status IN ('won','lost','settled','withdrawn')
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'win_rate', (
      SELECT CASE WHEN COUNT(*) FILTER (WHERE status IN ('won','lost')) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (WHERE status = 'won')::NUMERIC
          / NULLIF(COUNT(*) FILTER (WHERE status IN ('won','lost')),0)::NUMERIC * 100, 1) END
      FROM cases WHERE firm_id = p_firm_id
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'by_status', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('status', status, 'count', cnt)), '[]'::jsonb)
      FROM (
        SELECT status, COUNT(*) AS cnt FROM cases
        WHERE firm_id = p_firm_id GROUP BY status
      ) s
    ),
    'by_case_type', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'type', ct, 'count', cnt, 'won', won
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(case_type,'অজানা') AS ct,
          COUNT(*) AS cnt,
          COUNT(*) FILTER (WHERE status = 'won') AS won
        FROM cases WHERE firm_id = p_firm_id
        GROUP BY COALESCE(case_type,'অজানা')
      ) s
    ),
    'by_court', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'court', court, 'count', cnt
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(court_name,'অজানা') AS court, COUNT(*) AS cnt
        FROM cases WHERE firm_id = p_firm_id
        GROUP BY COALESCE(court_name,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 8
      ) s
    ),
    'monthly_new_cases', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'count', cnt
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(created_at, 'YYYY-MM') AS m, COUNT(*) AS cnt
        FROM cases WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ) s
    ),
    'avg_case_duration_days', (
      SELECT COALESCE(ROUND(AVG(EXTRACT(EPOCH FROM (COALESCE(updated_at,NOW()) - created_at))/86400))::INT, 0)
      FROM cases WHERE firm_id = p_firm_id
        AND status IN ('won','lost','settled')
        AND updated_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'by_lawyer', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'lawyer_name', name, 'total', total, 'active', active, 'won', won, 'lost', lost
      ) ORDER BY total DESC), '[]'::jsonb)
      FROM (
        SELECT up.full_name AS name,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE c.status IN ('active','pending','hearing','judgement_pending')) AS active,
          COUNT(*) FILTER (WHERE c.status = 'won') AS won,
          COUNT(*) FILTER (WHERE c.status = 'lost') AS lost
        FROM cases c
        JOIN user_profiles up ON up.id = c.assigned_lawyer_id
        WHERE c.firm_id = p_firm_id
        GROUP BY up.full_name
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_case_report(UUID, DATE, DATE) TO authenticated;

-- Hearings report
CREATE OR REPLACE FUNCTION get_hearing_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_hearings', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date
    ),
    'completed', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date AND status = 'completed'
    ),
    'adjourned', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date AND status = 'adjourned'
    ),
    'upcoming', (
      SELECT COUNT(*) FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date > CURRENT_DATE AND hearing_date <= CURRENT_DATE + 30
        AND status = 'scheduled'
    ),
    'adjournment_rate', (
      SELECT CASE WHEN COUNT(*) FILTER (WHERE status IN ('completed','adjourned')) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (WHERE status = 'adjourned')::NUMERIC
          / NULLIF(COUNT(*) FILTER (WHERE status IN ('completed','adjourned')),0)::NUMERIC * 100, 1) END
      FROM court_dates WHERE firm_id = p_firm_id
        AND hearing_date BETWEEN p_start_date AND p_end_date
    ),
    'by_court', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('court', court, 'count', cnt) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(court_name,'অজানা') AS court, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY COALESCE(court_name,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 8
      ) s
    ),
    'by_day_of_week', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'day_num', day_num, 'count', cnt
      ) ORDER BY day_num), '[]'::jsonb)
      FROM (
        SELECT EXTRACT(DOW FROM hearing_date)::INT AS day_num, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY EXTRACT(DOW FROM hearing_date)
      ) s
    ),
    'monthly_hearings', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'total', total, 'completed', completed, 'adjourned', adjourned
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(hearing_date,'YYYY-MM') AS m,
          COUNT(*) AS total,
          COUNT(*) FILTER (WHERE status='completed') AS completed,
          COUNT(*) FILTER (WHERE status='adjourned') AS adjourned
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(hearing_date,'YYYY-MM')
      ) s
    ),
    'heatmap', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', d, 'count', cnt
      ) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT hearing_date::DATE AS d, COUNT(*) AS cnt
        FROM court_dates WHERE firm_id = p_firm_id
          AND hearing_date BETWEEN p_start_date AND p_end_date
        GROUP BY hearing_date::DATE
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_hearing_report(UUID, DATE, DATE) TO authenticated;

-- Team report
CREATE OR REPLACE FUNCTION get_team_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'members', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'user_id', up.id,
        'name', up.full_name,
        'role', up.role,
        'cases_active', (
          SELECT COUNT(*) FROM cases
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status IN ('active','pending','hearing','judgement_pending')
        ),
        'cases_closed', (
          SELECT COUNT(*) FROM cases
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status IN ('won','lost','settled')
            AND updated_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'tasks_completed', (
          SELECT COUNT(*) FROM tasks
          WHERE firm_id = p_firm_id AND assigned_to = up.id
            AND status = 'done'
            AND completed_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'tasks_on_time', (
          SELECT COUNT(*) FROM tasks
          WHERE firm_id = p_firm_id AND assigned_to = up.id
            AND status = 'done'
            AND completed_at::DATE BETWEEN p_start_date AND p_end_date
            AND (due_date IS NULL OR completed_at::DATE <= due_date)
        ),
        'hearings_attended', (
          SELECT COUNT(*) FROM court_dates
          WHERE firm_id = p_firm_id AND assigned_lawyer_id = up.id
            AND status = 'completed'
            AND hearing_date BETWEEN p_start_date AND p_end_date
        ),
        'docs_uploaded', (
          SELECT COUNT(*) FROM client_documents
          WHERE firm_id = p_firm_id AND uploaded_by_user_id = up.id
            AND created_at::DATE BETWEEN p_start_date AND p_end_date
        ),
        'revenue_collected', (
          SELECT COALESCE(SUM(p.amount),0)
          FROM payments p
          JOIN invoices i ON i.id = p.invoice_id
          LEFT JOIN cases c ON c.id = i.case_id
          WHERE p.firm_id = p_firm_id
            AND c.assigned_lawyer_id = up.id
            AND p.payment_date BETWEEN p_start_date AND p_end_date
        )
      )), '[]'::jsonb)
      FROM user_profiles up
      WHERE up.firm_id = p_firm_id
        AND COALESCE(up.is_active, true) = true
        AND up.role IN ('owner','senior_lawyer','junior_lawyer')
    ),
    'activity_heatmap', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', d, 'count', cnt
      ) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT created_at::DATE AS d, COUNT(*) AS cnt
        FROM activity_log WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY created_at::DATE
      ) s
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_team_report(UUID, DATE, DATE) TO authenticated;

-- Clients report
CREATE OR REPLACE FUNCTION get_client_report(
  p_firm_id UUID,
  p_start_date DATE,
  p_end_date DATE
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  RETURN jsonb_build_object(
    'total_clients', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND COALESCE(status,'active') = 'active'
    ),
    'new_this_period', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND created_at::DATE BETWEEN p_start_date AND p_end_date
    ),
    'with_active_cases', (
      SELECT COUNT(DISTINCT client_id) FROM cases
      WHERE firm_id = p_firm_id
        AND status IN ('active','pending','hearing','judgement_pending')
        AND client_id IS NOT NULL
    ),
    'portal_enabled', (
      SELECT COUNT(*) FROM clients WHERE firm_id = p_firm_id
        AND COALESCE(portal_enabled,false) = true
    ),
    'top_by_cases', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'client_name', client_name, 'case_count', case_count, 'active_cases', active_cases
      ) ORDER BY case_count DESC), '[]'::jsonb)
      FROM (
        SELECT c.full_name AS client_name,
          COUNT(cs.id) AS case_count,
          COUNT(cs.id) FILTER (WHERE cs.status IN ('active','pending','hearing','judgement_pending')) AS active_cases
        FROM clients c
        LEFT JOIN cases cs ON cs.client_id = c.id AND cs.firm_id = p_firm_id
        WHERE c.firm_id = p_firm_id
        GROUP BY c.full_name
        HAVING COUNT(cs.id) > 0
        ORDER BY COUNT(cs.id) DESC LIMIT 8
      ) s
    ),
    'by_district', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'district', district, 'count', cnt
      ) ORDER BY cnt DESC), '[]'::jsonb)
      FROM (
        SELECT COALESCE(district,'অজানা') AS district, COUNT(*) AS cnt
        FROM clients WHERE firm_id = p_firm_id
          AND COALESCE(status,'active') = 'active'
        GROUP BY COALESCE(district,'অজানা')
        ORDER BY COUNT(*) DESC LIMIT 10
      ) s
    ),
    'monthly_new', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'month', m, 'count', cnt
      ) ORDER BY m), '[]'::jsonb)
      FROM (
        SELECT TO_CHAR(created_at,'YYYY-MM') AS m, COUNT(*) AS cnt
        FROM clients WHERE firm_id = p_firm_id
          AND created_at::DATE BETWEEN p_start_date AND p_end_date
        GROUP BY TO_CHAR(created_at,'YYYY-MM')
      ) s
    ),
    'retention_rate', (
      SELECT CASE WHEN COUNT(*) = 0 THEN 0
        ELSE ROUND(COUNT(*) FILTER (
          WHERE (SELECT COUNT(*) FROM cases WHERE client_id = c.id AND firm_id = p_firm_id) > 1
        )::NUMERIC / NULLIF(COUNT(*),0)::NUMERIC * 100, 1) END
      FROM clients c WHERE c.firm_id = p_firm_id
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION get_client_report(UUID, DATE, DATE) TO authenticated;