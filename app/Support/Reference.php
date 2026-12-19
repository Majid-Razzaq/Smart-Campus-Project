<?php

namespace App\Support;

/** Fixed labels shared by notifications, timeline notes and AI explanations. */
class Reference
{
    public const STATUS_LABELS = [
        'submitted' => 'Submitted',
        'under-review' => 'Under Review',
        'assigned' => 'Assigned',
        'in-progress' => 'In Progress',
        'resolved' => 'Resolved',
    ];

    public const IMPACT_LABELS = [
        'individual' => 'Only me',
        'group' => 'A class or group',
        'safety' => 'Safety risk / whole building',
    ];
}
