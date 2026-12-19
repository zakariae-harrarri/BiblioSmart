<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Adherent extends Model
{
    protected $fillable = ['nom', 'prenom', 'email', 'telephone'];

    // Un adherent peut faire plusieurs emprunts
    public function emprunts()
    {
        return $this->hasMany(Emprunt::class);
    }

    // Compte de connexion de l'adherent (facultatif)
    public function user()
    {
        return $this->hasOne(User::class);
    }
}
