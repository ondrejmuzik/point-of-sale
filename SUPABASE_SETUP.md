# Supabase Database Setup Guide

This guide will help you set up Supabase as the database backend for the Point of Sale app.

## Step 1: Create a Supabase Account and Project

1. Go to [https://supabase.com](https://supabase.com)
2. Sign up for a free account (if you don't have one)
3. Click "New Project"
4. Fill in the project details:
   - **Name**: Choose a name (e.g., "beverage-pos")
   - **Database Password**: Create a strong password (save it somewhere safe)
   - **Region**: Choose the closest region to your location
   - **Pricing Plan**: Free tier is sufficient
5. Click "Create new project" and wait for initialization (~2 minutes)

## Step 2: Get Your API Credentials

1. Once your project is ready, go to **Settings** (gear icon in sidebar)
2. Click on **API** in the settings menu
3. You'll need two values:
   - **Project URL** (under "Project URL")
   - **anon/public key** (under "Project API keys")
4. Keep these values handy for the next step

## Step 3: Configure Environment Variables

1. In your project root, create a file named `.env.local`
2. Add your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**Important**: Replace the placeholder values with your actual credentials from Step 2.

## Step 4: Create Database Tables

1. In your Supabase dashboard, click on the **SQL Editor** icon in the sidebar
2. Click "New Query"
3. Copy and paste the following SQL script:

```sql
-- Create orders table
CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  order_number INTEGER NOT NULL,
  items JSONB NOT NULL,
  total TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  is_staff_order BOOLEAN DEFAULT FALSE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on completed status for filtering
CREATE INDEX idx_orders_completed ON orders(completed);

-- Create index on is_staff_order for statistics filtering
CREATE INDEX idx_orders_is_staff_order ON orders(is_staff_order);
```

4. Click "Run" to execute the script
5. You should see "Success. No rows returned" message
6. In a new query, run [sql/2026-12-order-number.sql](sql/2026-12-order-number.sql).
   It makes the database assign order numbers (highest + 1) and refuse
   duplicates. The app relies on it: without it, orders cannot be saved.
7. In a new query, run [sql/2026-12-payment-method.sql](sql/2026-12-payment-method.sql).
   It adds the `payment_method` column (cash or QR). The app saves it with
   every order: without it, orders cannot be saved.
8. In a new query, run [sql/2026-12-free-type.sql](sql/2026-12-free-type.sql).
   It adds the `free_type` column (internal or PASTELKA free order). The app
   saves it with every order: without it, orders cannot be saved.

## Step 5: Enable Realtime (Optional but Recommended)

Realtime allows multiple devices to see updates instantly.

1. In Supabase dashboard, go to **Database** → **Replication**
2. Find the `orders` table in the list
3. Toggle the switch to enable replication for the `orders` table
4. Click "Save"

## Step 6: Configure Row Level Security (RLS)

For this temporary event app, we'll disable RLS to allow all access. For production use, you should configure proper policies.

1. In Supabase dashboard, go to **Authentication** → **Policies**
2. Find the `orders` table
3. Click "Disable RLS" (for simplicity)

**Alternative (More Secure)**: If you want to keep RLS enabled, add these policies:

```sql
-- Allow all operations on orders table
CREATE POLICY "Allow all operations on orders"
  ON orders
  FOR ALL
  USING (true)
  WITH CHECK (true);
```

## Step 7: Test the Connection

1. Save all your changes
2. Start your development server:
   ```bash
   npm run dev
   ```
3. Open the app in your browser
4. Try creating an order
5. Check the Supabase dashboard → **Table Editor** → **orders** to see if the order was saved

## Verification Checklist

- [ ] Supabase project created
- [ ] `.env.local` file created with credentials
- [ ] `orders` table created and `sql/2026-12-order-number.sql` run
- [ ] Realtime enabled for orders table
- [ ] RLS configured or disabled
- [ ] App successfully creates and displays orders

## Database Schema Reference

### `orders` Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | BIGINT | Primary key (timestamp-based) |
| `order_number` | INTEGER | User-facing order number, unique, assigned by the database |
| `items` | JSONB | Array of order items with details |
| `total` | TEXT | Total price as string (e.g., "120") |
| `timestamp` | TEXT | Time string (e.g., "14:30:25") |
| `completed` | BOOLEAN | Order completion status |
| `is_staff_order` | BOOLEAN | Whether the order is free of charge (internal or PASTELKA) |
| `free_type` | TEXT | `staff` (internal), `pastelka`, or empty (paid orders; older free orders count as internal) |
| `note` | TEXT | Optional note/comment for the order |
| `payment_method` | TEXT | `cash`, `qr`, or empty (staff orders, older orders) |
| `created_at` | TIMESTAMP | Auto-generated creation timestamp |

## Database Migrations

If you already have an existing database and need to add the `note` column:

1. Go to **SQL Editor** in your Supabase dashboard
2. Run this migration:

```sql
-- Add note column to existing orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS note TEXT;
```

3. Click "Run" to execute

### Order numbers assigned by the database (December 2026)

Since 2026 the database assigns order numbers, so two devices can no longer
give the same number to different orders. Run
[sql/2026-12-order-number.sql](sql/2026-12-order-number.sql) in the SQL Editor:

- **after** purging old orders (old data may contain duplicate numbers, which
  the new unique constraint rejects), and
- **before** deploying the app version that relies on it (it leaves
  `order_number` empty and lets the database fill it in).

New databases need it too: run it right after the Step 4 script.

### Payment method: cash or QR (December 2026)

Orders record how they were paid, so Statistics can split the money taken in
into cash and QR payments. Run
[sql/2026-12-payment-method.sql](sql/2026-12-payment-method.sql) in the SQL
Editor **before** deploying the app version that saves `payment_method`.
Older orders keep an empty value and show as "nezjištěno" in Statistics.

### Two kinds of free orders: internal and PASTELKA (December 2026)

Free orders are either internal (😈) or for the PASTELKA group (🖍️), and
Statistics shows them separately. Run
[sql/2026-12-free-type.sql](sql/2026-12-free-type.sql) in the SQL Editor
**before** deploying the app version that saves `free_type`. Older free orders
keep an empty value and count as internal.

### `settings` table removed (December 2026)

Older versions kept an order-number counter in a `settings` table. Nothing
uses it any more. In an existing database, drop it:

```sql
DROP TABLE IF EXISTS settings;
DROP FUNCTION IF EXISTS update_updated_at_column();
```

## Troubleshooting

### Error: "Missing Supabase environment variables"
- Check that `.env.local` exists in your project root
- Verify the variable names start with `VITE_`
- Restart your dev server after creating/modifying `.env.local`

### Error: "relation 'orders' does not exist"
- Make sure you ran the SQL script from Step 4
- Check the SQL Editor for any error messages
- Verify you're connected to the correct project

### Orders not syncing between devices
- Enable Realtime replication (Step 5)
- Check browser console for connection errors
- Verify both devices are using the same Supabase project

### Error: "new row violates row-level security policy"
- Disable RLS (Step 6) or add the policies shown
- Make sure the policy is applied to the `orders` table

## Need Help?

- Supabase Documentation: [https://supabase.com/docs](https://supabase.com/docs)
- Supabase Discord: [https://discord.supabase.com](https://discord.supabase.com)

## Next Steps

Once your database is set up and working:

1. **Test on multiple devices**: Open the app on different browsers/devices to verify sync
2. **Add data export**: Implement CSV/Excel export functionality (future enhancement)
3. **Configure offline mode**: Add service worker for offline support (future enhancement)
4. **Backup your data**: Use Supabase's backup features before the event
