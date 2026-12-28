<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBookRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isPatch = $this->isMethod('PATCH') || $this->isMethod('PUT');

        return [
            'title' => [$isPatch ? 'sometimes' : 'required', 'string', 'max:255'],
            'author' => [$isPatch ? 'sometimes' : 'required', 'string', 'max:255'],
            'file_path' => [$isPatch ? 'sometimes' : 'required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'title.required' => 'Judul buku wajib diisi',
            'author.required' => 'Nama penulis wajib diisi',
            'file_path.required' => 'File cover buku wajib diunggah',
            'file_path.uploaded' => 'Cover gagal diunggah, pastikan ukurannya maksimal 2 MB',
            'file_path.image' => 'File harus berupa gambar',
            'file_path.mimes' => 'Format gambar harus jpg, jpeg, png, atau webp',
            'file_path.max' => 'Ukuran gambar maksimal 2 MB',
        ];
    }
}
