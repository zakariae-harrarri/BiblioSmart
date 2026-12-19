<?php

use App\Http\Controllers\Api\AdherentController;
use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategorieController;
use App\Http\Controllers\Api\EmpruntController;
use App\Http\Controllers\Api\LivreController;
use Illuminate\Support\Facades\Route;

// Connexion : 10 essais par minute au maximum
Route::post('login', [AuthController::class, 'login'])->middleware('throttle:10,1');

// Utilisateur connecte (admin ou adherent)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('me', [AuthController::class, 'me']);
    Route::post('logout', [AuthController::class, 'logout']);

    Route::apiResource('livres', LivreController::class)->only(['index', 'show']);
    // L'adherent demande un emprunt, ou annule sa demande en attente
    Route::get('mes-emprunts', [EmpruntController::class, 'mesEmprunts']);
    Route::post('mes-emprunts', [EmpruntController::class, 'demander']);
    Route::delete('mes-emprunts/{emprunt}', [EmpruntController::class, 'annuler']);
    Route::get('mes-notifications', [EmpruntController::class, 'mesNotifications']);
    Route::post('mes-notifications/vu', [EmpruntController::class, 'notificationsVues']);
    Route::post('ai/recommandations', [AiController::class, 'recommandations']);

    // Admin seulement
    Route::middleware('admin')->group(function () {
        Route::apiResource('categories', CategorieController::class);
        Route::apiResource('livres', LivreController::class)->except(['index', 'show']);
        Route::apiResource('adherents', AdherentController::class);
        // L'admin ne cree pas d'emprunt : il accepte ou refuse les demandes
        Route::get('notifications', [EmpruntController::class, 'notifications']);
        Route::apiResource('emprunts', EmpruntController::class)->except(['store']);
        Route::post('emprunts/{emprunt}/accepter', [EmpruntController::class, 'accepter']);
        Route::post('emprunts/{emprunt}/refuser', [EmpruntController::class, 'refuser']);

        // QR code : retrouver un emprunt, puis enregistrer le retour
        Route::get('emprunts/code/{code}', [EmpruntController::class, 'parCode']);
        Route::post('emprunts/{emprunt}/retour', [EmpruntController::class, 'retour']);

        Route::post('ai/resume', [AiController::class, 'resume']);
    });
});
