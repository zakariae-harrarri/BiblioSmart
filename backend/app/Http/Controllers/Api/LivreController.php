<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Livre;
use Illuminate\Http\Request;

class LivreController extends Controller
{
    private array $rules = [
        'titre' => 'required|string|max:255',
        'auteur' => 'required|string|max:255',
        'annee' => 'nullable|integer|min:0|max:2100',
        'quantite' => 'required|integer|min:0',
        'resume' => 'nullable|string',
        'categorie_id' => 'required|exists:categories,id',
    ];

    public function index()
    {
        return Livre::with('categorie')->avecEmpruntsEnCours()->orderBy('titre')->get();
    }

    public function store(Request $request)
    {
        $livre = Livre::create($request->validate($this->rules));
        return response()->json($livre->load('categorie'), 201);
    }

    // Page detail d'un livre ; l'admin voit aussi qui a le livre en ce moment
    public function show(Request $request, Livre $livre)
    {
        $livre->load('categorie')->loadCount(['emprunts as emprunts_en_cours' => fn ($q) => $q->enCours()]);
        if ($request->user()->estAdmin()) {
            $livre->load(['emprunts' => fn ($q) => $q->enCours()->with('adherent')->orderBy('date_retour_prevue')]);
        }

        return $livre;
    }

    public function update(Request $request, Livre $livre)
    {
        $livre->update($request->validate($this->rules));
        return $livre->load('categorie');
    }

    public function destroy(Livre $livre)
    {
        $livre->delete();
        return response()->noContent();
    }
}
