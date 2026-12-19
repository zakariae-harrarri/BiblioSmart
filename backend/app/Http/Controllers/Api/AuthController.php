<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    // POST /api/login : verifie le mot de passe et renvoie un jeton (token) Sanctum
    public function login(Request $request)
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', $data['email'])->first();
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => 'E-mail ou mot de passe incorrect.']);
        }

        return [
            'token' => $user->createToken('web')->plainTextToken,
            'user' => $this->profil($user),
        ];
    }

    // GET /api/me : utilisateur connecte
    public function me(Request $request)
    {
        return $this->profil($request->user());
    }

    // POST /api/logout : supprime le jeton utilise
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }

    private function profil(User $user): array
    {
        return $user->only(['id', 'name', 'email', 'role']);
    }
}
