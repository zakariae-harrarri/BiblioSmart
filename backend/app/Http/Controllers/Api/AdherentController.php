<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Adherent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdherentController extends Controller
{
    private function rules(?Adherent $adherent = null): array
    {
        return [
            'nom' => 'required|string|max:255',
            'prenom' => 'required|string|max:255',
            'email' => [
                'required', 'email', 'max:255',
                Rule::unique('adherents', 'email')->ignore($adherent?->id),
                Rule::unique('users', 'email')->ignore($adherent?->user?->id),
            ],
            'telephone' => 'nullable|string|max:30',
            'password' => 'nullable|string|min:8|max:255',
        ];
    }

    // Cree ou met a jour le compte de connexion de l'adherent
    private function enregistrerCompte(Adherent $adherent, ?string $password): void
    {
        $compte = $adherent->user;
        if (! $compte && ! $password) {
            return; // pas de mot de passe : pas de compte
        }

        $infos = ['name' => "{$adherent->prenom} {$adherent->nom}", 'email' => $adherent->email];
        if ($password) {
            $infos['password'] = $password;
        }

        if ($compte) {
            $compte->update($infos);
            if ($password) {
                $compte->tokens()->delete(); // nouveau mot de passe : il faut se reconnecter
            }
        } else {
            $adherent->user()->create($infos + ['role' => 'adherent']);
        }
    }

    public function index()
    {
        return Adherent::withCount('emprunts')->withExists('user')->orderBy('nom')->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate($this->rules());

        $adherent = DB::transaction(function () use ($data) {
            $adherent = Adherent::create($data);
            $this->enregistrerCompte($adherent, $data['password'] ?? null);

            return $adherent;
        });

        return response()->json($adherent->withoutRelations(), 201);
    }

    public function show(Adherent $adherent)
    {
        return $adherent->load('emprunts.livre');
    }

    public function update(Request $request, Adherent $adherent)
    {
        $data = $request->validate($this->rules($adherent));

        DB::transaction(function () use ($adherent, $data) {
            $adherent->update($data);
            $this->enregistrerCompte($adherent, $data['password'] ?? null);
        });

        return $adherent->withoutRelations();
    }

    public function destroy(Adherent $adherent)
    {
        $adherent->user?->tokens()->delete();
        $adherent->delete(); // le compte est supprime aussi (cascade)

        return response()->noContent();
    }
}
