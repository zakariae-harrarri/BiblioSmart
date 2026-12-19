<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Livre extends Model
{
    protected $fillable = ['titre', 'auteur', 'annee', 'quantite', 'resume', 'categorie_id'];

    // Un livre appartient a une categorie
    public function categorie()
    {
        return $this->belongsTo(Categorie::class);
    }

    public function emprunts()
    {
        return $this->hasMany(Emprunt::class);
    }

    // Ajoute emprunts_en_cours (nombre d'exemplaires sortis) a chaque livre
    public function scopeAvecEmpruntsEnCours($query)
    {
        return $query->withCount(['emprunts as emprunts_en_cours' => fn ($q) => $q->enCours()]);
    }

    // Exemplaires restants = quantite totale - emprunts acceptes pas encore rendus
    public function exemplairesDisponibles(): int
    {
        return $this->quantite - $this->emprunts()->enCours()->count();
    }
}
