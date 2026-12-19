<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Categorie;
use Illuminate\Http\Request;

class CategorieController extends Controller
{
    private array $rules = [
        'nom' => 'required|string|max:255',
        'description' => 'nullable|string|max:255',
    ];

    // GET /api/categories
    public function index()
    {
        return Categorie::withCount('livres')->orderBy('nom')->get();
    }

    // POST /api/categories
    public function store(Request $request)
    {
        $data = $request->validate(['nom' => 'required|string|max:255|unique:categories,nom'] + $this->rules);
        return response()->json(Categorie::create($data), 201);
    }

    // GET /api/categories/{id}
    public function show(Categorie $category)
    {
        return $category->load('livres');
    }

    // PUT /api/categories/{id}
    public function update(Request $request, Categorie $category)
    {
        $data = $request->validate(['nom' => 'required|string|max:255|unique:categories,nom,' . $category->id] + $this->rules);
        $category->update($data);
        return $category;
    }

    // DELETE /api/categories/{id}
    public function destroy(Categorie $category)
    {
        $category->delete();
        return response()->noContent(); // 204
    }
}
