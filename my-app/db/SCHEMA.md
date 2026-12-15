# IgniteX GrowthOS — Database Schema Documentation

## Overview
IgniteX GrowthOS uses a normalized relational schema designed for **PostgreSQL 15+ / Supabase** in production (via `DATABASE_URL` or `POSTGRES_URL`) and **local SQLite (`node:sqlite`)** for zero-config local development and automated testing when `DATABASE_URL` is absent.

## Migrations
1. `db/migrations/001_init.sql` — Core tables, primary keys (`UUID`), foreign key constraints, unique constraints, composite indexes, check constraints, and soft-deletion columns (`deleted_at`, `is_archived`).
2. `db/migrations/002_rls_policies.sql` — Supabase Row Level Security policies denying `anon` access across all CRM tables and scoping `SALES_EXECUTIVE` access to assigned records while granting `ADMIN` and `SUPER_ADMIN` their authorized scopes.

## Domain Groups
- **Identity & Security**: `roles`, `users`, `sessions`, `password_resets`, `user_invitations`, `login_history`, `audit_logs`
- **Acquisition**: `lead_sources`, `leads`, `prospects`
- **Sales Execution**: `deals`, `proposals`, `proposal_items`, `follow_ups`, `tasks`
- **Delivery & Customers**: `clients`, `contacts`, `projects`, `project_tasks`, `client_payments`
- **Communications & System**: `activities`, `attachments`, `notifications`, `email_logs`, `integrations`, `automation_rules`, `import_jobs`, `system_settings`

## Backup & Recovery
- **PostgreSQL / Supabase**: Use `pg_dump --format=custom --no-owner` on a scheduled cron or Supabase automated daily PITR backups.
- **GrowthOS Export**: Super Admins can export permitted CSV/JSON datasets from `/dashboard/settings` and import validated CSV batches via `/api/crm/imports`.
