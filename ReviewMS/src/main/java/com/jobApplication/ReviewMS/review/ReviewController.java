package com.jobApplication.ReviewMS.review;

import com.jobApplication.ReviewMS.messaging.ReviewMessageproducer;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/reviews")
public class ReviewController {
    @Autowired
    ReviewService reviewService;
    @Autowired
    ReviewMessageproducer reviewMessageproducer;
    @GetMapping
    public ResponseEntity<List<Review>> getAllReviews(@RequestParam Long companyId){
        return new ResponseEntity<>(reviewService.getAllReviews(companyId), HttpStatus.OK);
    }
    @PostMapping
    public ResponseEntity<String> addReviews(@RequestParam Long companyId,
                                             @RequestBody Review review){
        boolean isReviewSaved = reviewService.addReviews(companyId, review);
        if(isReviewSaved) {
            reviewMessageproducer.sendMessage(review);
            return ResponseEntity.ok("review added successfully!!");
        }
        else
            return new ResponseEntity<>("Review not Added", HttpStatus.NOT_FOUND);
    }
    @GetMapping("/{reviewId}")
    public ResponseEntity<Review> getReview(@PathVariable Long reviewId){
        return  new ResponseEntity<>(reviewService.getReview(reviewId),HttpStatus.OK);
    }

    @PutMapping("/{reviewId}")
    public ResponseEntity<String> updateReview(@PathVariable Long reviewId,
                                               @RequestBody Review review){
        boolean isUpdated = reviewService.updateReview(reviewId,review);
        if (isUpdated){
            return new ResponseEntity<>("Review upated successfully !!", HttpStatus.OK);
        }else {
            return new ResponseEntity<>("Not Found", HttpStatus.NOT_FOUND);
        }
    }

    @DeleteMapping("{reviewId}")
    public ResponseEntity<String> deleteReview(@PathVariable Long reviewId){
        boolean isDeleted = reviewService.deleteReview(reviewId);
        if (isDeleted){
            return new ResponseEntity<>("deleted successfully!!", HttpStatus.OK);
        }else{
            return new ResponseEntity<>("Not deleted !!", HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping("/averageRating")
    public Double getAveragerating(@RequestParam("companyId") Long CompanyId){
        List<Review> reviewList = reviewService.getAllReviews(CompanyId);
        return reviewList.stream()
                .map(Review :: getRating)
                .filter(r -> r!=null && !r.isBlank())
                .mapToDouble(Double :: parseDouble)
                .average()
                .orElse(0.0);
    }
}
