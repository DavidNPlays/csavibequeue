package js;

public class main {
    
}


1a:

public String findWinner(int numLaps) {
    double r1 = carOne.getLapTime(numLaps);
    double r2 = carTwo.getLapTime(numLaps);

    if(r1<r2) {
        return "Car 1 wins!";
    }
    if(r2<r1) {
        return "Car 2 wins!";
    }
    else {
        return "Tie!";
    }
}