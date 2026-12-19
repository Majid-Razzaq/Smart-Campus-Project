<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Department with its routed category ids and (when loaded via withCount /
 * controller aggregates) the workload numbers the admin console shows.
 */
class DepartmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'description' => $this->description ?? '',
            'categories' => $this->categories->pluck('id')->values(),
            'head' => $this->head,
            'email' => $this->email,
            'phone' => $this->phone,
            'location' => $this->location ?? '',
            'status' => $this->status,
            'assigned' => (int) ($this->assigned_count ?? 0),
            'resolved' => (int) ($this->resolved_count ?? 0),
            'open' => (int) (($this->assigned_count ?? 0) - ($this->resolved_count ?? 0)),
            'avgHours' => round((float) ($this->avg_hours ?? 0), 2),
        ];
    }
}
