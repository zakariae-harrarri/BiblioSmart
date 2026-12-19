<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Emprunt extends Model
{
    protected $fillable = ['livre_id', 'adherent_id', 'date_emprunt', 'date_retour_prevue', 'rendu', 'statut', 'vu_adherent'];

    protected $casts = ['rendu' => 'boolean', 'vu_adherent' => 'boolean', 'date_emprunt' => 'date:Y-m-d', 'date_retour_prevue' => 'date:Y-m-d', 'date_retour' => 'date:Y-m-d'];

    // Les trois etats d'une demande d'emprunt
    public const EN_ATTENTE = 'en_attente';
    public const ACCEPTE = 'accepte';
    public const REFUSE = 'refuse';

    protected static function booted(): void
    {
        // Chaque nouvel emprunt recoit un code unique, imprime en QR code
        static::creating(function (Emprunt $emprunt) {
            $emprunt->code ??= self::nouveauCode();
        });

        // La date de retour suit l'etat "rendu"
        static::saving(function (Emprunt $emprunt) {
            if ($emprunt->isDirty('rendu')) {
                $emprunt->date_retour = $emprunt->rendu ? now()->toDateString() : null;
            }
        });
    }

    public static function nouveauCode(): string
    {
        // Sans 0, O, 1 et I : plus facile a taper a la main
        $lettres = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $code = '';
        for ($i = 0; $i < 10; $i++) {
            $code .= $lettres[random_int(0, strlen($lettres) - 1)];
        }

        return 'EMP-' . $code;
    }

    // Emprunts qui occupent un exemplaire : acceptes et pas encore rendus
    public function scopeEnCours($query)
    {
        return $query->where('statut', self::ACCEPTE)->where('rendu', false);
    }

    // Emprunts en cours dont la date de retour est depassee
    public function scopeEnRetard($query)
    {
        return $query->enCours()->where('date_retour_prevue', '<', now()->toDateString());
    }

    public function livre()
    {
        return $this->belongsTo(Livre::class);
    }

    public function adherent()
    {
        return $this->belongsTo(Adherent::class);
    }
}
