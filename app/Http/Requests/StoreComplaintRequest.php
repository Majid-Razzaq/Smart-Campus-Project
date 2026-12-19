<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreComplaintRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:8', 'max:160'],
            'description' => ['required', 'string', 'min:20', 'max:2000'],
            'category' => ['required', 'exists:categories,id'],
            'impact' => ['required', 'in:individual,group,safety'],
            'campus' => ['required', 'string', 'max:40'],
            'building' => ['required', 'string', 'max:60'],
            'room' => ['required', 'string', 'max:60'],
            // Compressed image as a data URL (≈2 MB decoded); decoded and re-verified in the controller.
            'attachment' => ['nullable', 'string', 'regex:#^data:image/(jpeg|png|webp);base64,#', 'max:4000000'],
        ];
    }
}
