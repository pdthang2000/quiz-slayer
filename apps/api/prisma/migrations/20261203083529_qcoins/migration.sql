-- CreateTable
CREATE TABLE "qcoin_wallet" (
    "user_id" UUID NOT NULL,
    "balance" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "qcoin_wallet_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "qcoin_ledger_entry" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "day" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "session_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "qcoin_ledger_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "unfrozen_day" (
    "user_id" UUID NOT NULL,
    "scope" TEXT NOT NULL,
    "day" DATE NOT NULL,

    CONSTRAINT "unfrozen_day_pkey" PRIMARY KEY ("user_id","scope","day")
);

-- CreateIndex
CREATE INDEX "qcoin_ledger_entry_user_id_day_idx" ON "qcoin_ledger_entry"("user_id", "day");

-- CreateIndex
CREATE UNIQUE INDEX "qcoin_ledger_entry_user_id_session_id_key" ON "qcoin_ledger_entry"("user_id", "session_id");

-- DP-80, DP-75: once a day, also when two requests race (ADR-020).
CREATE UNIQUE INDEX "qcoin_ledger_entry_one_check_in_a_day" ON "qcoin_ledger_entry"("user_id", "day") WHERE "reason" = 'check-in';
CREATE UNIQUE INDEX "qcoin_ledger_entry_one_first_set_a_day" ON "qcoin_ledger_entry"("user_id", "day") WHERE "reason" = 'first-set';
