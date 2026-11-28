CREATE TABLE "EmailSignInChallenge" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeDigest" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "EmailSignInChallenge_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EmailSignInChallenge_email_key" ON "EmailSignInChallenge"("email");
CREATE INDEX "EmailSignInChallenge_expiresAt_idx" ON "EmailSignInChallenge"("expiresAt");
