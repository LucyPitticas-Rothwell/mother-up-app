import React, { useState } from "react";
import { InvokeLLM } from "@/integrations/Core";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Search, Loader2, X, Plus } from "lucide-react";

export default function FoodSearchModal({ open, onClose, onSubmit }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFood, setSelectedFood] = useState(null);
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState("grams");
  const [isSearching, setIsSearching] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const response = await InvokeLLM({
        prompt: `Search for foods matching "${searchQuery}". Return 5 common food options with basic nutritional info per 100g.`,
        response_json_schema: {
          type: "object",
          properties: {
            foods: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  calories_per_100g: { type: "number" },
                  protein_per_100g: { type: "number" },
                  carbs_per_100g: { type: "number" },
                  fat_per_100g: { type: "number" }
                }
              }
            }
          }
        }
      });
      setSearchResults(response.foods || []);
    } catch (error) {
      console.error("Error searching foods:", error);
      alert("Sorry, we couldn't search for foods right now. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectFood = (food) => {
    setSelectedFood(food);
    setAmount("100");
  };

  const handleAddFood = async () => {
    if (!selectedFood || !amount) return;
    
    setIsCalculating(true);
    try {
      const multiplier = parseFloat(amount) / 100;
      const adjustedNutrition = {
        food_description: `${amount}${unit} ${selectedFood.name}`,
        calories: Math.round(selectedFood.calories_per_100g * multiplier),
        protein: Math.round(selectedFood.protein_per_100g * multiplier),
        carbs: Math.round(selectedFood.carbs_per_100g * multiplier),
        fat: Math.round(selectedFood.fat_per_100g * multiplier)
      };
      
      onSubmit(adjustedNutrition);
      setSearchQuery("");
      setSearchResults([]);
      setSelectedFood(null);
      setAmount("");
    } catch (error) {
      console.error("Error calculating nutrition:", error);
    } finally {
      setIsCalculating(false);
    }
  };

  const resetSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setSelectedFood(null);
    setAmount("");
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Search Foods</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {!selectedFood ? (
            <>
              <div className="flex gap-2">
                <Input
                  placeholder="Search for a food..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <Button onClick={handleSearch} disabled={isSearching || !searchQuery.trim()}>
                  {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-gray-700">Select a food:</h3>
                  {searchResults.map((food, index) => (
                    <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleSelectFood(food)}>
                      <CardContent className="p-3">
                        <div className="flex justify-between items-center">
                          <p className="font-medium text-gray-900">{food.name}</p>
                          <p className="text-sm text-gray-600">{food.calories_per_100g} cal/100g</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">{selectedFood.name}</h3>
                <Button variant="ghost" size="icon" onClick={resetSearch}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-600">Per 100g:</p>
                <p className="text-sm"><strong>{selectedFood.calories_per_100g}</strong> calories, <strong>{selectedFood.protein_per_100g}g</strong> protein</p>
              </div>

              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="flex-1"
                  />
                  <Select value={unit} onValueChange={setUnit}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="grams">g</SelectItem>
                      <SelectItem value="ml">ml</SelectItem>
                      <SelectItem value="cups">cups</SelectItem>
                      <SelectItem value="pieces">pcs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={handleAddFood} 
                  disabled={!amount || isCalculating}
                  className="w-full bg-gray-900 hover:bg-gray-800"
                >
                  {isCalculating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Add to Log
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}