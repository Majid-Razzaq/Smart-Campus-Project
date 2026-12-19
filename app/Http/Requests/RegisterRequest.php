<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80'],
            'studentId' => ['required', 'string', 'regex:/^[A-Za-z0-9][A-Za-z0-9-]{3,19}$/', 'unique:students,id'],
            'email' => ['required', 'email', 'max:120', 'unique:students,email'],
            'department' => ['required', 'string', 'max:60'],
            'semester' => ['required', 'integer', 'between:1,8'],
            'password' => ['required', 'string', 'min:8', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'studentId.unique' => 'This student ID is already registered.',
            'email.unique' => 'An account with this university email already exists.',
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'studentId' => strtoupper(trim((string) $this->studentId)),
            'email' => strtolower(trim((string) $this->email)),
        ]);
    }
}
