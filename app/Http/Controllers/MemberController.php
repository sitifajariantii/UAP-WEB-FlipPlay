<?php

namespace App\Http\Controllers;

use App\Http\Resources\BookResource;
use App\Http\Resources\MemberResource;
use App\Models\Book;
use App\Models\Member;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MemberController extends Controller
{
    /**
     * Menampilkan semua member beserta buku yang sedang dipinjam.
     */
    public function index()
    {
        $members = Member::with('books')->paginate(10);

        return MemberResource::collection($members);
    }

    /**
     * Menampilkan satu member beserta buku yang sedang dipinjam.
     */
    public function show(Member $member)
    {
        return new MemberResource($member->load('books'));
    }

    /**
     * Meminjam buku untuk member tertentu.
     * Transaksi dan lockForUpdate mencegah dua request meminjam buku yang sama
     * pada waktu yang hampir bersamaan.
     */
    public function borrowBook(Request $request, Member $member)
    {
        $request->validate([
            'book_id' => 'required|exists:books,id',
        ]);

        $book = DB::transaction(function () use ($request, $member) {
            $book = Book::whereKey($request->input('book_id'))
                ->lockForUpdate()
                ->firstOrFail();

            if (! $book->is_available || $book->member_id !== null) {
                return null;
            }

            $book->update([
                'member_id' => $member->id,
                'is_available' => false,
            ]);

            return $book->fresh(['member']);
        });

        if ($book === null) {
            return response()->json([
                'message' => 'Buku sedang dipinjam atau tidak tersedia.',
            ], 409);
        }

        return response()->json([
            'message' => 'Buku berhasil dipinjam.',
            'data' => new BookResource($book),
        ], 200);
    }

    /**
     * Mengembalikan buku yang sedang dipinjam oleh member tertentu.
     */
    public function returnBook(Member $member, Book $book)
    {
        $returnedBook = DB::transaction(function () use ($member, $book) {
            $lockedBook = Book::whereKey($book->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $lockedBook->member_id !== (int) $member->id) {
                return null;
            }

            $lockedBook->update([
                'member_id' => null,
                'is_available' => true,
            ]);

            return $lockedBook->fresh();
        });

        if ($returnedBook === null) {
            return response()->json([
                'message' => 'Buku ini tidak tercatat sebagai pinjaman anggota tersebut.',
            ], 409);
        }

        return response()->json([
            'message' => 'Buku berhasil dikembalikan.',
            'data' => new BookResource($returnedBook),
        ], 200);
    }
}
