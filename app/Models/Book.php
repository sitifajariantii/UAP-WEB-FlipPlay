<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Book extends Model
{
    protected $fillable = ['title', 'author', 'file_path', 'is_available', 'member_id'];

    protected $casts = ['is_available' => 'boolean'];

    public function member()
    {
        return $this->belongsTo(Member::class);
    }
}
