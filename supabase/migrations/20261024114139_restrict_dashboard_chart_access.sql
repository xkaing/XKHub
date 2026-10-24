-- The dashboard is private; aggregation must respect the caller's model RLS.
alter function public.public_model_chart_data() security invoker;
revoke execute on function public.public_model_chart_data() from anon;
