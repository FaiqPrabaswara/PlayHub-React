-- CreateTable
CREATE TABLE "games" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "genre" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "developer" TEXT NOT NULL,
    "tahunRilis" INTEGER NOT NULL,
    "sudahDimainkan" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "games_nama_key" ON "games"("nama");
